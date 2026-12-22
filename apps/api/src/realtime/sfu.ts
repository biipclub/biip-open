import { routePartyTracksRequest } from "partytracks/server";
import type { Env } from "../env";

export function sfu(env: Env, request: Request) {
  if (!env.REALTIME_APP_ID || !env.REALTIME_APP_TOKEN) {
    return Response.json({ error: "o vídeo ainda não foi ligado: falta REALTIME_APP_ID e REALTIME_APP_TOKEN" }, { status: 503 });
  }
  return routePartyTracksRequest({ appId: env.REALTIME_APP_ID, token: env.REALTIME_APP_TOKEN, prefix: "/partytracks", request });
}

/**
 * Quem assiste sem login só pode puxar faixas (location "remote"). Publicar câmera/mic
 * (location "local") continua exigindo sessão: assim visitante não gasta nem abusa do SFU.
 */
export async function watchOnly(env: Env, request: Request) {
  if (new URL(request.url).pathname.endsWith("/tracks/new")) {
    const body = (await request
      .clone()
      .json()
      .catch(() => null)) as { tracks?: { location?: string }[] } | null;
    if (!body?.tracks?.length || body.tracks.some((t) => t.location !== "remote")) {
      return Response.json({ error: "entre no biip club pra abrir câmera ou microfone" }, { status: 401 });
    }
  }
  return sfu(env, request);
}

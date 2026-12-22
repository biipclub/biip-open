import type { MiddlewareHandler } from "hono";
import type { Ctx } from "../env";
import { token } from "./ids";

/**
 * Mesma política do _headers dos assets estáticos, valendo de verdade (não só report-only). Script inline só roda
 * com o nonce desta resposta, que o blog põe nos scripts dele: um script injetado por conteúdo de usuário não roda.
 */
const BASE =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob:; font-src 'self' data:; worker-src 'self' blob:; connect-src 'self' wss: https://us.i.posthog.com https://us-assets.i.posthog.com https://api.github.com https://raw.githubusercontent.com https://cloudflareinsights.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'";
const csp = (nonce: string) =>
  `script-src 'self' https://us-assets.i.posthog.com https://static.cloudflareinsights.com 'nonce-${nonce}'; ${BASE}`;

const HEADERS: Record<string, string> = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
};

/** Cabeçalhos de proteção do navegador em tudo que o Worker responde (menos o upgrade do WebSocket). */
export const secureHeaders: MiddlewareHandler<Ctx> = async (c, next) => {
  const nonce = token();
  c.set("nonce", nonce);
  await next();
  if (c.res.status === 101 || c.res.webSocket) return;
  const res = new Response(c.res.body, c.res);
  for (const [name, value] of Object.entries(HEADERS)) if (!res.headers.has(name)) res.headers.set(name, value);
  // A resposta do Worker sempre leva a política com o nonce dela (mesmo quando veio dos assets com a do _headers).
  res.headers.set("content-security-policy", csp(nonce));
  res.headers.delete("content-security-policy-report-only");
  c.res = undefined;
  c.res = res;
};

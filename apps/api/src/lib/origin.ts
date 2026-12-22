import type { Context, MiddlewareHandler } from "hono";
import type { Ctx } from "../env";
import { nope } from "./errors";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

const allowed = (c: Context<Ctx>, origin: string) => origin === new URL(c.req.url).origin || origin === c.env.APP_URL;

/**
 * Pedido que muda alguma coisa (e a abertura do WebSocket) só vale vindo do próprio site. O cookie é SameSite=Lax,
 * mas isso não barra um subdomínio de *.biip.club. Cliente sem navegador (sem Origin nem Sec-Fetch-Site) passa:
 * quem chega assim não carrega o cookie de ninguém.
 */
export const sameOrigin: MiddlewareHandler<Ctx> = async (c, next) => {
  const upgrade = c.req.header("upgrade")?.toLowerCase() === "websocket";
  if (SAFE.has(c.req.method) && !upgrade) return next();
  // O webhook da AbacatePay e o agent do curso se autenticam sozinhos (assinatura e Bearer), sem cookie.
  if (c.req.path === "/api/billing/abacatepay" || /^bearer\s/i.test(c.req.header("authorization") ?? "")) return next();
  const origin = c.req.header("origin");
  const site = c.req.header("sec-fetch-site");
  if (origin ? !allowed(c, origin) : site && site !== "same-origin" && site !== "none")
    throw nope.forbidden("esse pedido não veio do biip club");
  await next();
};

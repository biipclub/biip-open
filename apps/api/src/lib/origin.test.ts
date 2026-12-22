import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { Ctx, Env } from "../env";
import { sameOrigin } from "./origin";

const app = new Hono<Ctx>()
  .use("*", sameOrigin)
  .all("/api/*", (c) => c.text("ok"))
  .onError((err, c) => c.text(err.message, 403));
const env = { APP_URL: "https://biip.club" } as Env;
const call = (path: string, init: RequestInit) => app.request(`https://biip.club${path}`, init, env);

describe("pedido que muda estado só do próprio site", () => {
  it("aceita o próprio site e clientes sem navegador", async () => {
    expect((await call("/api/posts", { method: "POST", headers: { origin: "https://biip.club" } })).status).toBe(200);
    expect((await call("/api/posts", { method: "POST" })).status).toBe(200);
    expect((await call("/api/posts", { method: "GET", headers: { origin: "https://golpe.com" } })).status).toBe(200);
  });

  it("recusa outro site e subdomínio", async () => {
    for (const origin of ["https://golpe.com", "https://painel.biip.club", "null"])
      expect((await call("/api/posts", { method: "POST", headers: { origin } })).status, origin).toBe(403);
    expect((await call("/api/me", { method: "PATCH", headers: { "sec-fetch-site": "same-site" } })).status).toBe(403);
  });

  it("checa a origem na abertura do WebSocket", async () => {
    const ws = (origin: string) => call("/api/rooms/r_1/ws", { headers: { upgrade: "websocket", origin } });
    expect((await ws("https://golpe.com")).status).toBe(403);
    expect((await ws("https://biip.club")).status).toBe(200);
  });

  it("deixa passar o webhook e o agent, que se autenticam sozinhos", async () => {
    expect((await call("/api/billing/abacatepay", { method: "POST", headers: { origin: "https://abacatepay.com" } })).status).toBe(200);
    expect((await call("/api/course/edit/lessons", { method: "POST", headers: { authorization: "Bearer x" } })).status).toBe(200);
  });
});

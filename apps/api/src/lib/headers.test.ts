import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { Ctx } from "../env";
import { nope } from "./errors";
import { secureHeaders } from "./headers";

// Igual o app de produção: o middleware vem antes das rotas e o onError responde os erros.
const app = new Hono<Ctx>()
  .use("*", secureHeaders)
  .get("/ok", (c) => c.json({ ok: true }))
  .get("/html", (c) => c.html("<p>oi</p>"))
  .get("/boom", () => {
    throw nope.forbidden();
  })
  .onError((err, c) => c.json({ error: err.message }, 403));

describe("cabeçalhos de proteção", () => {
  for (const path of ["/ok", "/html", "/boom", "/nao-existe"])
    it(`${path} sai com nosniff, frame e CSP`, async () => {
      const res = await app.request(path);
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("x-frame-options")).toBe("SAMEORIGIN");
      expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
      const csp = res.headers.get("content-security-policy") ?? "";
      expect(csp).toContain("frame-ancestors 'self'");
      expect(csp).toMatch(/script-src [^;]*'nonce-[\w-]+'/);
      expect(csp).not.toContain("unsafe-inline' https://us-assets");
      expect(csp.split(";")[0]).not.toContain("unsafe-inline");
    });

  it("o nonce do script inline é o mesmo da política, e muda a cada resposta", async () => {
    const page = new Hono<Ctx>().use("*", secureHeaders).get("/", (c) => c.html(`<script nonce="${c.get("nonce")}">1</script>`));
    const a = await page.request("/");
    const b = await page.request("/");
    const nonce = /nonce="([^"]+)"/.exec(await a.text())![1];
    expect(a.headers.get("content-security-policy")).toContain(`'nonce-${nonce}'`);
    expect(b.headers.get("content-security-policy")).not.toContain(`'nonce-${nonce}'`);
  });
});

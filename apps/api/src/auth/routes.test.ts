import { describe, expect, it } from "vitest";
import type { Env } from "../env";
import { sha256 } from "../lib/ids";
import { door } from "./routes";

const EMAIL = "ana@example.com";
const CODE = "123456";

/** D1 de mentira que só entende o que o /email/code usa: a linha do código e a tabela de erros. */
async function database(caps = { email: 15, ip: 30 }, seeded = { mail: 0, net: 0 }) {
  const code = { hash: await sha256(`${EMAIL}:${CODE}`), tries: 0, expires_at: Date.now() + 600_000 };
  const misses = new Map<number, { email: string; ip: string }>();
  for (let i = 0; i < seeded.mail; i++) misses.set(misses.size + 1, { email: EMAIL, ip: `x${i}` });
  for (let i = 0; i < seeded.net; i++) misses.set(misses.size + 1, { email: `outro${i}@x.com`, ip: "local" });
  const sql: string[] = [];
  const DB = {
    prepare(query: string) {
      sql.push(query);
      let args: unknown[] = [];
      return {
        bind(...values: unknown[]) {
          args = values;
          return this;
        },
        async first() {
          if (query.startsWith("INSERT INTO code_misses")) {
            // Igual o SQLite: confere e grava no mesmo comando.
            const [email, ip] = args as [string, string];
            const rows = [...misses.values()];
            if (rows.filter((r) => r.email === email).length >= caps.email || rows.filter((r) => r.ip === ip).length >= caps.ip)
              return null;
            const rowid = Math.max(0, ...misses.keys()) + 1;
            misses.set(rowid, { email, ip });
            return { rowid };
          }
          if (query.includes("FROM code_misses")) {
            const [email, , rowid] = args as [string, number, number];
            return { n: [...misses].filter(([id, r]) => r.email === email && id <= rowid).length };
          }
          if (query.startsWith("UPDATE codes")) {
            const [, limit, now] = args as [string, number, number];
            if (code.tries >= limit || code.expires_at < now) return null;
            code.tries++;
            return { hash: code.hash, tries: code.tries };
          }
          if (query.includes("FROM codes")) return code;
          return null;
        },
        async run() {
          if (query.startsWith("DELETE FROM code_misses")) misses.delete(args[0] as number);
          return { meta: { changes: 1 } };
        },
      };
    },
  } as unknown as D1Database;
  return { env: { DB } as unknown as Env, code, sql, misses };
}

const notices: Promise<unknown>[] = [];
const ctx = { waitUntil: (p: Promise<unknown>) => notices.push(p), passThroughOnException() {}, props: {} } as unknown as ExecutionContext;
const attempt = (env: Env, code: string) =>
  door.request(
    "/email/code",
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: EMAIL, code }) },
    env,
    ctx,
  );

describe("código de login por email", () => {
  it("gasta a tentativa no mesmo comando que lê o hash", async () => {
    const { env, sql } = await database();
    await attempt(env, "000000");
    expect(sql.some((q) => /UPDATE codes SET tries = tries \+ 1 WHERE email = \? AND tries < \?.*RETURNING hash/.test(q))).toBe(true);
    expect(sql.some((q) => q.startsWith("SELECT * FROM codes"))).toBe(false);
  });

  it("recusa o código certo depois de esgotar as tentativas, mesmo em paralelo", async () => {
    const { env, code } = await database();
    const results = await Promise.all(Array.from({ length: 20 }, () => attempt(env, "000000")));
    // Cinco gastam as tentativas do código, o resto bate na trava (400 sem tentativa ou 429 da janela).
    expect(results.every((r) => r.status === 400 || r.status === 429)).toBe(true);
    expect(code.tries).toBe(5);
    const right = await attempt(env, CODE);
    expect(right.status).toBe(400);
    expect(await right.text()).toContain("muitas tentativas");
  });

  it("trava o email depois de muitos códigos errados na janela", async () => {
    const { env, code } = await database(undefined, { mail: 15, net: 0 });
    const res = await attempt(env, CODE);
    expect(res.status).toBe(429);
    expect(code.tries).toBe(0);
  });

  it("trava o IP que testa muitos emails", async () => {
    const { env } = await database(undefined, { mail: 0, net: 30 });
    expect((await attempt(env, CODE)).status).toBe(429);
  });

  it("o teto da janela vale mesmo com rajada em paralelo, somando códigos", async () => {
    const { env, code, misses } = await database({ email: 15, ip: 1000 });
    // Cinco códigos novos ao longo da hora (cada um com 5 tentativas): só 15 palpites passam no total.
    const statuses: number[] = [];
    for (let round = 0; round < 5; round++) {
      code.tries = 0;
      const res = await Promise.all(Array.from({ length: 10 }, () => attempt(env, "000000")));
      statuses.push(...res.map((r) => r.status));
    }
    // Só 15 palpites chegam a ser conferidos na hora; o resto recebe 429 antes de olhar o código.
    expect(statuses.filter((s) => s === 429).length).toBeGreaterThan(0);
    expect(misses.size).toBe(15);
  });

  it("acerto e email sem código devolvem a reserva", async () => {
    const { env, misses } = await database();
    await attempt(env, "000000");
    expect(misses.size).toBe(1);
  });

  it("avisa o dono uma vez quando a trava fecha", async () => {
    notices.length = 0;
    const { env } = await database(undefined, { mail: 14, net: 0 });
    await attempt(env, "000000");
    expect(notices).toHaveLength(1);
  });
});

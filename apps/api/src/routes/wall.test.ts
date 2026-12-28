import { Hono } from "hono";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it } from "vitest";
import type { User, WallNote } from "@connect/shared";
import type { Ctx, Env } from "../env";
import { publicWall, wall } from "./wall";

// O schema real: as migrations rodam num SQLite em memória com a mesma interface do D1.
function fakeEnv() {
  const dir = fileURLToPath(new URL("../../migrations/", import.meta.url).href);
  const db = new DatabaseSync(":memory:");
  for (const f of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort())
    db.exec(readFileSync(`${dir}${f}`, "utf8"));
  const statement = (sql: string, args: unknown[] = []) => ({
    bind: (...v: unknown[]) => statement(sql, v),
    first: async () => (db.prepare(sql).get(...(args as never[])) as unknown) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...(args as never[])) }),
    run: async () => db.prepare(sql).run(...(args as never[])),
  });
  return { env: { DB: { prepare: (sql: string) => statement(sql) } } as unknown as Env, db };
}

const person = (id: string, role = "member", onboarded = true) => ({ id, role, onboarded }) as User;
const ana = person("u_ana");
const bia = person("u_bia");
const adm = person("u_adm", "admin");

describe("mural", () => {
  let fake: ReturnType<typeof fakeEnv>;
  beforeEach(() => (fake = fakeEnv()));

  const send = (me: User, method: string, path: string, body?: unknown) =>
    new Hono<Ctx>()
      .use("*", async (c, next) => (c.set("me", me), next()))
      .route("/wall", wall)
      .request(`/wall${path}`, { method, body: body === undefined ? undefined : JSON.stringify(body) }, fake.env);
  const stick = async (me: User, text = "oi") =>
    (await (await send(me, "POST", "", { text, color: "yellow", x: 10, y: 20 })).json()) as WallNote;
  const read = async () => (await (await publicWall.request("/", {}, fake.env)).json()) as WallNote[];

  it("membro cola, e o recado do adm vem marcado", async () => {
    expect((await stick(ana)).staff).toBe(false);
    expect((await stick(adm)).staff).toBe(true);
  });

  it("membro não consegue se passar por adm", async () => {
    const res = await send(ana, "POST", "", { text: "oi", color: "white", x: 0, y: 0, staff: true });
    expect(((await res.json()) as WallNote).staff).toBe(false);
  });

  it("membro não tira nem move o recado do adm", async () => {
    const note = await stick(adm);
    expect((await send(ana, "DELETE", `/${note.id}`)).status).toBe(403);
    expect((await send(ana, "PATCH", `/${note.id}`, { x: 0, y: 0 })).status).toBe(403);
    expect((await read()).some((n) => n.id === note.id)).toBe(true);
  });

  it("quem deixou de ser adm não tira mais o recado oficial", async () => {
    const note = await stick(adm);
    expect((await send(person("u_adm"), "DELETE", `/${note.id}`)).status).toBe(403);
  });

  it("cada um tira o seu; o adm tira qualquer um", async () => {
    const [one, two] = [await stick(ana), await stick(ana)];
    expect((await send(bia, "DELETE", `/${one.id}`)).status).toBe(403);
    expect((await send(ana, "DELETE", `/${one.id}`)).status).toBe(204);
    expect((await send(adm, "DELETE", `/${two.id}`)).status).toBe(204);
  });

  it("recusa vazio, lugar fora do mural, cor estranha, conta sem nome e suspensa", async () => {
    const good = { text: "oi", color: "white", x: 0, y: 0 };
    expect((await send(ana, "POST", "", { ...good, text: "  " })).status).toBe(400);
    expect((await send(ana, "POST", "", { ...good, x: 9999 })).status).toBe(400);
    expect((await send(ana, "POST", "", { ...good, color: "url(x)" })).status).toBe(400);
    expect((await send(person("u_novo", "member", false), "POST", "", good)).status).toBe(403);
    fake.db.exec("PRAGMA foreign_keys = OFF; INSERT INTO bans (user_id, by_id, at) VALUES ('u_bia', 'u_adm', 1)");
    expect((await send(bia, "POST", "", good)).status).toBe(403);
  });

  it("para no 21º recado do dia, menos pro adm", async () => {
    for (let i = 0; i < 20; i++) await stick(ana);
    expect((await send(ana, "POST", "", { text: "oi", color: "white", x: 0, y: 0 })).status).toBe(429);
    for (let i = 0; i < 20; i++) await stick(adm);
    expect((await send(adm, "POST", "", { text: "oi", color: "white", x: 0, y: 0 })).status).toBe(201);
  });
});

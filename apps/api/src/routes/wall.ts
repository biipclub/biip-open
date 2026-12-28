import { Hono } from "hono";
import { WALL_COLORS, noteMax, ownsNote, WALL, type WallColor, type WallNote } from "@connect/shared";
import type { Ctx } from "../env";
import { nope } from "../lib/errors";
import { id } from "../lib/ids";
import { iso } from "../lib/rows";
import { int, pick, text } from "../lib/validate";

const SHOWN = 150;
const PER_DAY = 20;
const FRESH = 15_000;

interface Row {
  id: string;
  user_id: string | null;
  text: string;
  color: string;
  staff: number;
  x: number;
  y: number;
  created_at: number;
  name: string | null;
}

const toNote = (r: Row): WallNote => ({
  id: r.id,
  text: r.text,
  color: r.color as WallColor,
  staff: !!r.staff,
  x: r.x,
  y: r.y,
  at: iso(r.created_at),
  author: r.user_id ? { id: r.user_id, name: r.name ?? "alguém que saiu" } : null,
});

const COLUMNS = "n.id, n.user_id, n.text, n.color, n.staff, n.x, n.y, n.created_at, u.name";

// É a página inicial e todo mundo recebe a mesma lista: guardar uns segundos poupa a cota de leitura do D1.
let kept: { at: number; notes: WallNote[] } | null = null;

async function list(db: D1Database) {
  if (kept && Date.now() - kept.at < FRESH) return kept.notes;
  const { results } = await db
    .prepare(
      `SELECT ${COLUMNS} FROM wall_notes n LEFT JOIN users u ON u.id = n.user_id ORDER BY n.staff DESC, n.created_at DESC LIMIT ${SHOWN}`,
    )
    .all<Row>();
  kept = { at: Date.now(), notes: results.map(toNote) };
  return kept.notes;
}

async function noteOf(db: D1Database, noteId: string) {
  const row = await db
    .prepare(`SELECT ${COLUMNS} FROM wall_notes n LEFT JOIN users u ON u.id = n.user_id WHERE n.id = ?`)
    .bind(noteId)
    .first<Row>();
  if (!row) throw nope.gone("esse recado já saiu do mural");
  return toNote(row);
}

const spot = (body: Record<string, unknown>) => ({
  x: int(body.x, -WALL.x, WALL.x, "lugar"),
  y: int(body.y, 0, WALL.y, "lugar"),
});

/** Sem login: qualquer um lê o mural. */
export const publicWall = new Hono<Ctx>().get("/", async (c) => c.json(await list(c.env.DB)));

export const wall = new Hono<Ctx>()
  .post("/", async (c) => {
    const me = c.get("me");
    const db = c.env.DB;
    // Antes de dizer o nome, a conta usa o começo do email, que não pode aparecer aqui.
    if (!me.onboarded) throw nope.forbidden("falta dizer seu nome antes de escrever");
    const staff = me.role === "admin";
    const body = await c.req.json<Record<string, unknown>>();
    const says = text(body.text, noteMax(staff), "recado").replace(/\n{3,}/g, "\n\n");
    if (!says) throw nope.bad("escreve alguma coisa no recado");
    const color = pick(body.color, WALL_COLORS, "cor");
    const { x, y } = spot(body);
    const now = Date.now();
    if (await db.prepare("SELECT 1 FROM bans WHERE user_id = ?").bind(me.id).first()) throw nope.forbidden("sua conta está suspensa");
    if (!staff) {
      const today = await db
        .prepare("SELECT COUNT(*) AS n FROM wall_notes WHERE user_id = ? AND created_at > ?")
        .bind(me.id, now - 86_400_000)
        .first<{ n: number }>();
      if ((today?.n ?? 0) >= PER_DAY) throw nope.slow("você já colou bastante recado hoje. volta amanhã?");
    }
    const noteId = id("n");
    await db
      .prepare("INSERT INTO wall_notes (id, user_id, text, color, staff, x, y, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(noteId, me.id, says, color, staff ? 1 : 0, x, y, now)
      .run();
    kept = null;
    return c.json(await noteOf(db, noteId), 201);
  })

  .patch("/:id", async (c) => {
    const note = await noteOf(c.env.DB, c.req.param("id"));
    if (!ownsNote(c.get("me"), note)) throw nope.forbidden("esse recado não é seu");
    const { x, y } = spot(await c.req.json<Record<string, unknown>>());
    await c.env.DB.prepare("UPDATE wall_notes SET x = ?, y = ? WHERE id = ?").bind(x, y, note.id).run();
    kept = null;
    return c.json({ ...note, x, y });
  })

  .delete("/:id", async (c) => {
    const note = await noteOf(c.env.DB, c.req.param("id"));
    if (!ownsNote(c.get("me"), note)) throw nope.forbidden("esse recado não é seu");
    await c.env.DB.prepare("DELETE FROM wall_notes WHERE id = ?").bind(note.id).run();
    kept = null;
    return c.body(null, 204);
  });

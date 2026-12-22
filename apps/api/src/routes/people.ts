import { Hono } from "hono";
import { streakFrom, toPublic, type PersonCard } from "@connect/shared";
import type { Ctx } from "../env";
import { nope } from "../lib/errors";
import { iso, toUser, type UserRow } from "../lib/rows";
import { isDev, subscriberMonths } from "../lib/badges";

async function stickersOf(db: D1Database, userId: string) {
  const { results } = await db
    .prepare(
      "SELECT e.id, e.title, e.starts_at FROM presence_stickers s JOIN events e ON e.id = s.event_id WHERE s.user_id = ? ORDER BY e.starts_at DESC",
    )
    .bind(userId)
    .all<{ id: string; title: string; starts_at: number }>();
  return results.map((r) => ({ eventId: r.id, title: r.title, startsAt: iso(r.starts_at) }));
}

export const publicPeople = new Hono<Ctx>().get("/:handle/card", async (c) => {
  const db = c.env.DB;
  const row = await db.prepare("SELECT * FROM users WHERE handle = ?").bind(c.req.param("handle")).first<UserRow>();
  if (!row) throw nope.gone("ninguém com esse @ por aqui");
  const [projects, attended, subMonths, dev, stickers] = await Promise.all([
    db
      .prepare(
        "SELECT COUNT(DISTINCT p.id) AS n, COUNT(s.user_id) AS stars FROM projects p LEFT JOIN stars s ON s.project_id = p.id WHERE p.owner_id = ?",
      )
      .bind(row.id)
      .first<{ n: number; stars: number }>(),
    db.prepare("SELECT week FROM attendance WHERE user_id = ?").bind(row.id).all<{ week: number }>(),
    subscriberMonths(db, row.id),
    isDev(db, row.id),
    stickersOf(db, row.id),
  ]);
  const card: PersonCard = {
    user: toPublic(toUser(row)),
    joinedAt: iso(row.joined_at),
    projects: projects?.n ?? 0,
    stars: projects?.stars ?? 0,
    streak: streakFrom(new Set(attended.results.map((r) => r.week))),
    subMonths,
    dev,
    stickers,
  };
  return c.json(card);
});

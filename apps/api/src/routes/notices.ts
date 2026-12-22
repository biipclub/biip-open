import { Hono } from "hono";
import type { Notice, NoticeKind } from "@connect/shared";
import type { Ctx } from "../env";
import { iso, marks, usersById } from "../lib/rows";

interface NoticeRow {
  id: string;
  kind: string;
  title: string;
  body: string;
  href: string;
  read: number;
  from_id: string | null;
  created_at: number;
}

export const notices = new Hono<Ctx>()
  .get("/", async (c) => {
    const { results } = await c.env.DB.prepare("SELECT * FROM notices WHERE user_id = ? ORDER BY created_at DESC LIMIT 30")
      .bind(c.get("me").id)
      .all<NoticeRow>();
    const from = await usersById(
      c.env.DB,
      results.flatMap((r) => (r.from_id ? [r.from_id] : [])),
    );
    return c.json(
      results.map<Notice>((r) => ({
        id: r.id,
        kind: r.kind as NoticeKind,
        title: r.title,
        body: r.body,
        href: r.href,
        read: !!r.read,
        createdAt: iso(r.created_at),
        from: r.from_id ? (from.get(r.from_id) ?? null) : null,
      })),
    );
  })

  .post("/read", async (c) => {
    const { ids } = await c.req.json<{ ids: string[] }>();
    const list = (Array.isArray(ids) ? ids : []).filter((i) => typeof i === "string").slice(0, 90);
    if (list.length)
      await c.env.DB.prepare(`UPDATE notices SET read = 1 WHERE user_id = ? AND id IN (${marks(list.length)})`)
        .bind(c.get("me").id, ...list)
        .run();
    return c.body(null, 204);
  });

import { Hono } from "hono";
import type { ConnectEvent, EventKind, Slot, User } from "@connect/shared";
import type { Ctx } from "../env";
import { full, hostOnly, ownerOnly, whoIs } from "../auth/sessions";
import { id } from "../lib/ids";
import { nope } from "../lib/errors";
import { int, maybe, pick, text } from "../lib/validate";
import { ghost, iso, usersById } from "../lib/rows";
import { tell } from "../lib/notify";
import { lineupOf, loadSlots, nextStart, nudgeRoom, PITCHING, type EventRow } from "../lib/slots";

const KINDS = ["tersaas", "pitch", "board", "convidado", "livre"] as const;

const runs = (me: User, e: Pick<EventRow, "host_id">) => me.id === e.host_id || me.role !== "member";

async function staff(db: D1Database) {
  const { results } = await db.prepare("SELECT id FROM users WHERE role IN ('admin', 'host')").all<{ id: string }>();
  return results.map((r) => r.id);
}

async function eventOf(db: D1Database, eventId: string) {
  const row = await db.prepare("SELECT * FROM events WHERE id = ?").bind(eventId).first<EventRow>();
  if (!row) throw nope.gone("evento não encontrado");
  return row;
}

async function round(db: D1Database, me: User, e: EventRow) {
  const all = await loadSlots(db, me.id, e.id, nextStart(e));
  return runs(me, e) ? all : all.filter((s) => s.status === "approved" || s.user.id === me.id);
}

async function top(db: D1Database, eventId: string, at: number) {
  const row = await db
    .prepare("SELECT MAX(position) AS n FROM slots WHERE event_id = ? AND starts_at = ? AND status = 'approved'")
    .bind(eventId, at)
    .first<{ n: number | null }>();
  return (row?.n ?? 0) + 1;
}

async function list(db: D1Database, meId: string, onlyId?: string): Promise<ConnectEvent[]> {
  const now = Date.now();
  const { results } = await db
    .prepare(
      `SELECT * FROM events WHERE ${onlyId ? "id = ?1" : "weekly = 1 OR (done_start IS NULL AND starts_at + duration * 60000 > ?1)"}`,
    )
    .bind(onlyId ?? now - 3_600_000)
    .all<EventRow>();
  const counts = await db
    .prepare("SELECT event_id, COUNT(*) AS n, MAX(user_id = ?) AS mine FROM rsvps GROUP BY event_id")
    .bind(meId)
    .all<{ event_id: string; n: number; mine: number }>();
  const going = new Map(counts.results.map((r) => [r.event_id, r]));
  const hosts = await usersById(
    db,
    results.map((r) => r.host_id),
  );
  const slots = new Map<string, Slot[]>(
    await Promise.all(
      results.filter((r) => PITCHING.has(r.kind)).map(async (r) => [r.id, await loadSlots(db, meId, r.id, nextStart(r, now))] as const),
    ),
  );
  return results
    .map((r) => ({
      id: r.id,
      kind: r.kind as EventKind,
      title: r.title,
      description: r.description,
      startsAt: iso(nextStart(r, now)),
      duration: r.duration,
      host: hosts.get(r.host_id) ?? ghost(r.host_id),
      roomId: r.room_id,
      lineup: lineupOf(slots.get(r.id) ?? []),
      rsvp: going.get(r.id)?.n ?? 0,
      goingByMe: !!going.get(r.id)?.mine,
      weekly: !!r.weekly,
      mySlot: slots.get(r.id)?.find((s) => s.user.id === meId) ?? null,
      waiting: slots.get(r.id)?.filter((s) => s.status === "pending").length ?? 0,
    }))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Sem login: a agenda aparece pra quem está só olhando; com sessão, já vem com o "eu vou". */
export const publicEvents = new Hono<Ctx>().get("/", async (c) => c.json(await list(c.env.DB, (await whoIs(c))?.user.id ?? "")));

export const events = new Hono<Ctx>()
  .get("/", async (c) => c.json(await list(c.env.DB, c.get("me").id)))

  .post("/", full, async (c) => {
    const me = c.get("me");
    hostOnly(me);
    const body = await c.req.json<Record<string, unknown>>();
    const startsAt = Date.parse(String(body.startsAt));
    if (!Number.isFinite(startsAt)) throw nope.bad("quando vai ser?");
    const kind = pick(body.kind, KINDS, "tipo");
    const eventId = id("e");
    const roomId = id("r");
    const title = text(body.title, 80, "título") || "encontro";
    const now = Date.now();
    await c.env.DB.batch([
      c.env.DB.prepare(
        "INSERT INTO events (id, kind, title, description, starts_at, duration, host_id, room_id, weekly, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      ).bind(
        eventId,
        kind,
        title,
        typeof body.description === "string" ? body.description.trim().slice(0, 400) : "",
        startsAt,
        int(body.duration, 15, 480, "duração"),
        me.id,
        roomId,
        body.weekly ? 1 : 0,
        now,
      ),
      c.env.DB.prepare(
        "INSERT INTO rooms (id, title, kind, event_id, opened_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ).bind(roomId, title, kind, eventId, me.id, now, now),
      c.env.DB.prepare("INSERT INTO rsvps (event_id, user_id) VALUES (?, ?)").bind(eventId, me.id),
    ]);
    const [event] = await list(c.env.DB, me.id, eventId);
    return c.json(event, 201);
  })

  .patch("/:id", full, async (c) => {
    const me = c.get("me");
    const row = await c.env.DB.prepare("SELECT * FROM events WHERE id = ?").bind(c.req.param("id")).first<EventRow>();
    if (!row) throw nope.gone("evento não encontrado");
    ownerOnly(me, row.host_id);
    const body = await c.req.json<Record<string, unknown>>();
    const startsAt = body.startsAt === undefined ? row.starts_at : Date.parse(String(body.startsAt));
    if (!Number.isFinite(startsAt)) throw nope.bad("quando vai ser?");
    const title = body.title === undefined ? row.title : text(body.title, 80, "título") || row.title;
    await c.env.DB.batch([
      c.env.DB.prepare(
        "UPDATE events SET kind = ?, title = ?, description = ?, starts_at = ?, duration = ?, weekly = ?, done_start = ? WHERE id = ?",
      ).bind(
        body.kind === undefined ? row.kind : pick(body.kind, KINDS, "tipo"),
        title,
        typeof body.description === "string" ? body.description.trim().slice(0, 400) : row.description,
        startsAt,
        body.duration === undefined ? row.duration : int(body.duration, 15, 480, "duração"),
        body.weekly === undefined ? row.weekly : body.weekly ? 1 : 0,
        // Remarcou: o encerramento era da data antiga.
        startsAt === row.starts_at ? row.done_start : null,
        row.id,
      ),
      c.env.DB.prepare("UPDATE rooms SET title = ? WHERE id = ?").bind(title, row.room_id),
    ]);
    const [event] = await list(c.env.DB, me.id, row.id);
    return c.json(event);
  })

  .delete("/:id", async (c) => {
    const row = await c.env.DB.prepare("SELECT host_id, room_id FROM events WHERE id = ?")
      .bind(c.req.param("id"))
      .first<{ host_id: string; room_id: string }>();
    if (!row) throw nope.gone("evento não encontrado");
    ownerOnly(c.get("me"), row.host_id);
    await c.env.DB.batch([
      c.env.DB.prepare("DELETE FROM events WHERE id = ?").bind(c.req.param("id")),
      c.env.DB.prepare("DELETE FROM rooms WHERE id = ?").bind(row.room_id),
      c.env.DB.prepare("UPDATE platform SET room_id = NULL WHERE room_id = ?").bind(row.room_id),
    ]);
    return c.body(null, 204);
  })

  .post("/:id/rsvp", async (c) => {
    const me = c.get("me");
    const eventId = c.req.param("id");
    const { going } = await c.req.json<{ going: boolean }>();
    if (going) await c.env.DB.prepare("INSERT OR IGNORE INTO rsvps (event_id, user_id) VALUES (?, ?)").bind(eventId, me.id).run();
    else await c.env.DB.prepare("DELETE FROM rsvps WHERE event_id = ? AND user_id = ?").bind(eventId, me.id).run();
    const [event] = await list(c.env.DB, me.id, eventId);
    if (!event) throw nope.gone("evento não encontrado");
    return c.json(event);
  })

  .get("/:id/slots", async (c) => {
    const e = await eventOf(c.env.DB, c.req.param("id"));
    return c.json(await round(c.env.DB, c.get("me"), e));
  })

  .post("/:id/slots", full, async (c) => {
    const me = c.get("me");
    const e = await eventOf(c.env.DB, c.req.param("id"));
    if (!PITCHING.has(e.kind)) throw nope.bad("esse encontro não tem palco aberto");
    const body = await c.req.json<{ projectId?: unknown; note?: unknown }>();
    const projectId = typeof body.projectId === "string" && body.projectId ? body.projectId : null;
    if (projectId) {
      const owned = await c.env.DB.prepare("SELECT 1 FROM projects WHERE id = ? AND owner_id = ?").bind(projectId, me.id).first();
      if (!owned) throw nope.forbidden("esse projeto não é seu");
    }
    const at = nextStart(e);
    const before = await c.env.DB.prepare("SELECT status, position FROM slots WHERE event_id = ? AND starts_at = ? AND user_id = ?")
      .bind(e.id, at, me.id)
      .first<{ status: string; position: number }>();
    const boss = runs(me, e);
    const status = boss || before?.status === "approved" ? "approved" : "pending";
    const position = status !== "approved" ? 0 : before?.status === "approved" ? before.position : await top(c.env.DB, e.id, at);
    await c.env.DB.prepare(
      `INSERT INTO slots (id, event_id, starts_at, user_id, project_id, note, status, position, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (event_id, starts_at, user_id) DO UPDATE SET project_id = excluded.project_id, note = excluded.note, status = excluded.status, position = excluded.position`,
    )
      .bind(id("sl"), e.id, at, me.id, projectId, maybe(body.note, 200) ?? "", status, position, Date.now())
      .run();
    if (!before && !boss)
      c.executionCtx.waitUntil(
        tell(c.env.DB, [e.host_id, ...(await staff(c.env.DB))], {
          kind: "slot",
          title: `${me.name.split(" ")[0]} quer apresentar`,
          body: e.title,
          href: `/apresentar?evento=${e.id}`,
          fromId: me.id,
        }),
      );
    if (status === "approved") c.executionCtx.waitUntil(nudgeRoom(c.env, e.room_id));
    return c.json(await round(c.env.DB, me, e));
  })

  .delete("/:id/slots/mine", async (c) => {
    const me = c.get("me");
    const e = await eventOf(c.env.DB, c.req.param("id"));
    await c.env.DB.prepare("DELETE FROM slots WHERE event_id = ? AND starts_at = ? AND user_id = ?").bind(e.id, nextStart(e), me.id).run();
    c.executionCtx.waitUntil(nudgeRoom(c.env, e.room_id));
    return c.json(await round(c.env.DB, me, e));
  })

  .patch("/:id/slots/:slot", async (c) => {
    const me = c.get("me");
    const e = await eventOf(c.env.DB, c.req.param("id"));
    if (!runs(me, e)) throw nope.forbidden("só quem conduz o encontro monta as apresentações");
    const slot = await c.env.DB.prepare("SELECT user_id, status, starts_at FROM slots WHERE id = ? AND event_id = ?")
      .bind(c.req.param("slot"), e.id)
      .first<{ user_id: string; status: string; starts_at: number }>();
    if (!slot) throw nope.gone("esse pedido não existe mais");
    const { status } = await c.req.json<{ status?: unknown }>();
    const next = pick(status, ["approved", "declined"] as const, "status");
    if (next !== slot.status) {
      await c.env.DB.prepare("UPDATE slots SET status = ?, position = ?, decided_by = ? WHERE id = ?")
        .bind(next, next === "approved" ? await top(c.env.DB, e.id, slot.starts_at) : 0, me.id, c.req.param("slot"))
        .run();
      c.executionCtx.waitUntil(
        tell(c.env.DB, [slot.user_id], {
          kind: "slot",
          title: next === "approved" ? "sua vaga no palco está confirmada" : "não rolou vaga no palco dessa vez",
          body:
            next === "approved" ? `${e.title}: chega um pouco antes, com a aba do projeto aberta.` : `${e.title}: pede de novo na próxima.`,
          href: `/apresentar?evento=${e.id}`,
          fromId: me.id,
        }),
      );
      c.executionCtx.waitUntil(nudgeRoom(c.env, e.room_id));
    }
    return c.json(await round(c.env.DB, me, e));
  })

  .put("/:id/slots", async (c) => {
    const me = c.get("me");
    const e = await eventOf(c.env.DB, c.req.param("id"));
    if (!runs(me, e)) throw nope.forbidden("só quem conduz o encontro monta as apresentações");
    const { order } = await c.req.json<{ order?: unknown }>();
    if (!Array.isArray(order) || !order.length || order.length > 100) throw nope.bad("ordem inválida");
    const at = nextStart(e);
    await c.env.DB.batch(
      order.map((slotId, i) =>
        c.env.DB.prepare("UPDATE slots SET position = ? WHERE id = ? AND event_id = ? AND starts_at = ? AND status = 'approved'").bind(
          i + 1,
          String(slotId),
          e.id,
          at,
        ),
      ),
    );
    c.executionCtx.waitUntil(nudgeRoom(c.env, e.room_id));
    return c.json(await round(c.env.DB, me, e));
  });

import type { EventKind, RoomSummary, Seat } from "@connect/shared";
import { nope } from "./errors";
import { iso, parse } from "./rows";

export interface RoomRow {
  id: string;
  title: string;
  kind: string;
  event_id: string | null;
  opened_by: string | null;
  live: number;
  started_at: number | null;
  people: string;
  count: number;
  recording: number;
  created_at: number;
  updated_at: number;
}

export const toSummary = (r: RoomRow): RoomSummary => ({
  id: r.id,
  title: r.title,
  kind: r.kind as EventKind,
  live: !!r.live,
  startedAt: r.started_at ? iso(r.started_at) : null,
  people: parse<Seat[]>(r.people, []).map((s) => s.user),
  count: r.count,
  eventId: r.event_id,
  recording: !!r.recording,
});

const GRACE = 2 * 60_000;

export async function tidyRooms(db: D1Database) {
  const stale = Date.now() - GRACE;
  await db.batch([
    db.prepare("DELETE FROM desks WHERE id IN (SELECT id FROM rooms WHERE kind = 'cowork' AND live = 0 AND updated_at < ?)").bind(stale),
    db.prepare("DELETE FROM rooms WHERE kind IN ('cowork', 'livre') AND event_id IS NULL AND live = 0 AND updated_at < ?").bind(stale),
  ]);
}

/** A call que fica sempre aberta e passa na página inicial. Nunca é limpa pelo tidyRooms. */
export const MAIN_ROOM = "principal";
/** Fora do ar: a home passa a mostrar só as salas de evento (terça de saas). Volta trocando pra true. */
export const MAIN_ROOM_OPEN = false;
const MAIN_TITLE = "Sala principal do biip club";

export async function findRoom(db: D1Database, roomId: string): Promise<RoomRow> {
  const found = await db.prepare("SELECT * FROM rooms WHERE id = ?").bind(roomId).first<RoomRow>();
  if (found) return found;
  const now = Date.now();
  if (roomId === MAIN_ROOM) {
    await db
      .prepare("INSERT OR IGNORE INTO rooms (id, title, kind, created_at, updated_at) VALUES (?, ?, 'principal', ?, ?)")
      .bind(MAIN_ROOM, MAIN_TITLE, now, now)
      .run();
    return (await db.prepare("SELECT * FROM rooms WHERE id = ?").bind(roomId).first<RoomRow>())!;
  }
  const event = await db
    .prepare("SELECT id, kind, title, host_id FROM events WHERE room_id = ?")
    .bind(roomId)
    .first<{ id: string; kind: string; title: string; host_id: string }>();
  const desk = event
    ? null
    : await db.prepare("SELECT name, host_id FROM desks WHERE id = ?").bind(roomId).first<{ name: string; host_id: string }>();
  if (!event && !desk) throw nope.gone("essa sala não existe");
  const row: RoomRow = {
    id: roomId,
    title: event?.title ?? desk!.name,
    kind: event?.kind ?? "cowork",
    event_id: event?.id ?? null,
    opened_by: event?.host_id ?? desk!.host_id,
    live: 0,
    started_at: null,
    people: "[]",
    count: 0,
    recording: 0,
    created_at: now,
    updated_at: now,
  };
  await db
    .prepare("INSERT OR IGNORE INTO rooms (id, title, kind, event_id, opened_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(row.id, row.title, row.kind, row.event_id, row.opened_by, now, now)
    .run();
  return row;
}

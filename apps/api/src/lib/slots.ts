import type { RoomState, Slot, SlotStatus } from "@connect/shared";
import type { Env } from "../env";
import { loadProjects } from "./projects";
import { ghost, iso, usersById } from "./rows";

const WEEK = 7 * 86_400_000;

export const PITCHING = new Set(["tersaas", "pitch"]);

export interface EventRow {
  id: string;
  kind: string;
  title: string;
  description: string;
  starts_at: number;
  duration: number;
  host_id: string;
  room_id: string;
  weekly: number;
  done_start: number | null;
}

interface SlotRow {
  id: string;
  event_id: string;
  starts_at: number;
  user_id: string;
  project_id: string | null;
  note: string;
  status: string;
  position: number;
  created_at: number;
}

export const nextStart = (e: Pick<EventRow, "starts_at" | "duration" | "weekly" | "done_start">, now = Date.now()) => {
  if (!e.weekly) return e.starts_at;
  const end = e.starts_at + e.duration * 60_000;
  const start = end > now ? e.starts_at : e.starts_at + Math.ceil((now - end) / WEEK) * WEEK;
  // A edição que o admin já encerrou não volta: vale a da outra semana.
  return e.done_start !== null && start <= e.done_start ? e.done_start + WEEK : start;
};

export async function loadSlots(db: D1Database, meId: string, eventId: string, startsAt: number): Promise<Slot[]> {
  const { results } = await db
    .prepare("SELECT * FROM slots WHERE event_id = ? AND starts_at = ? ORDER BY status = 'approved' DESC, position, created_at")
    .bind(eventId, startsAt)
    .all<SlotRow>();
  if (!results.length) return [];
  const ids = results.flatMap((r) => (r.project_id ? [r.project_id] : []));
  const [users, projects] = await Promise.all([
    usersById(
      db,
      results.map((r) => r.user_id),
    ),
    ids.length ? loadProjects(db, meId, "WHERE p.id IN (SELECT value FROM json_each(?2))", JSON.stringify(ids)) : [],
  ]);
  const byId = new Map(projects.map((p) => [p.id, p]));
  return results.map((r) => ({
    id: r.id,
    eventId: r.event_id,
    startsAt: iso(r.starts_at),
    user: users.get(r.user_id) ?? ghost(r.user_id),
    project: (r.project_id && byId.get(r.project_id)) || null,
    note: r.note,
    status: r.status as SlotStatus,
    position: r.position,
    createdAt: iso(r.created_at),
  }));
}

export const lineupOf = (slots: Slot[]): RoomState["lineup"] =>
  slots.filter((s) => s.status === "approved").map((s) => ({ user: s.user, project: s.project }));

export async function nudgeRoom(env: Env, roomId: string) {
  await env.ROOMS.get(env.ROOMS.idFromName(roomId))
    .fetch("https://room/lineup", { method: "POST" })
    .catch(() => {});
}

import type { Platform, PublicUser, ClientMessage, WeatherId } from "@connect/shared";
import type { Env } from "../env";
import { iso } from "./rows";
import { nextStart, type EventRow } from "./slots";

/** Não tem botão de abrir: o evento está aberto quando tem gente na sala dele. */
export async function readPlatform(db: D1Database): Promise<Platform> {
  const [look, live] = await Promise.all([
    db.prepare("SELECT weather FROM platform WHERE id = 1").first<{ weather: string | null }>(),
    db
      .prepare(
        "SELECT id, title, started_at, updated_at FROM rooms WHERE live = 1 AND count > 0 AND event_id IS NOT NULL ORDER BY kind = 'tersaas' DESC, count DESC LIMIT 1",
      )
      .first<{ id: string; title: string; started_at: number | null; updated_at: number }>(),
  ]);
  return {
    weather: (look?.weather ?? null) as WeatherId | null,
    open: live && { roomId: live.id, title: live.title, openedAt: iso(live.started_at ?? live.updated_at) },
  };
}

/** Marca a edição que já começou como encerrada: a agenda passa pra próxima. Antes da hora não muda nada, então pode repetir. */
export async function finishEdition(db: D1Database, roomId: string) {
  const event = await db.prepare("SELECT * FROM events WHERE room_id = ?").bind(roomId).first<EventRow>();
  if (!event) return;
  const start = nextStart(event);
  if (Date.now() >= start) await db.prepare("UPDATE events SET done_start = ? WHERE id = ?").bind(start, event.id).run();
}

/** Manda um comando da moderação direto pra sala, sem precisar estar conectado nela. */
export async function commandRoom(env: Env, roomId: string, user: PublicUser, msg: ClientMessage) {
  const said = await env.ROOMS.get(env.ROOMS.idFromName(roomId)).fetch("https://room/command", {
    method: "POST",
    body: JSON.stringify({ user, msg }),
  });
  if (!said.ok) throw new Error(`sala ${roomId}: ${said.status}`);
}

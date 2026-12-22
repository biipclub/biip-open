import type { Platform, PublicUser, ClientMessage, WeatherId } from "@connect/shared";
import type { Env } from "../env";
import { iso } from "./rows";

/** Evento esquecido aberto fecha sozinho depois disso. */
const FORGOTTEN = 12 * 3_600_000;

interface Row {
  weather: string | null;
  room_id: string | null;
  title: string | null;
  opened_at: number | null;
}

export async function readPlatform(db: D1Database): Promise<Platform> {
  const row = await db.prepare("SELECT weather, room_id, title, opened_at FROM platform WHERE id = 1").first<Row>();
  const open = !!row?.room_id && Date.now() - row.opened_at! < FORGOTTEN;
  return {
    weather: (row?.weather ?? null) as WeatherId | null,
    open: open ? { roomId: row.room_id!, title: row.title ?? "", openedAt: iso(row.opened_at!) } : null,
  };
}

/** Tranca a porta e marca a edição como encerrada. Só age se a sala é a que está aberta, então pode repetir. */
export const closeStage = (db: D1Database, roomId: string) =>
  db.batch([
    db
      .prepare(
        "UPDATE events SET done_start = (SELECT starts_at FROM platform WHERE id = 1) WHERE room_id = ?1 AND ?1 = (SELECT room_id FROM platform WHERE id = 1)",
      )
      .bind(roomId),
    db
      .prepare("UPDATE platform SET room_id = NULL, title = NULL, starts_at = NULL, opened_at = NULL WHERE id = 1 AND room_id = ?")
      .bind(roomId),
  ]);

/** Manda um comando da moderação direto pra sala, sem precisar estar conectado nela. */
export async function commandRoom(env: Env, roomId: string, user: PublicUser, msg: ClientMessage) {
  const said = await env.ROOMS.get(env.ROOMS.idFromName(roomId)).fetch("https://room/command", {
    method: "POST",
    body: JSON.stringify({ user, msg }),
  });
  if (!said.ok) throw new Error(`sala ${roomId}: ${said.status}`);
}

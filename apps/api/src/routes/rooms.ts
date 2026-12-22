import { Hono, type Context } from "hono";
import type { Ctx } from "../env";
import { nope } from "../lib/errors";
import { ownerOnly, whoIs } from "../auth/sessions";
import { findRoom, MAIN_ROOM, MAIN_ROOM_OPEN, tidyRooms, toSummary, type RoomRow } from "../lib/rooms";
import { readPlatform } from "../lib/platform";
import { toPublic, type RoomSummary, type User } from "@connect/shared";

async function liveRooms(db: D1Database) {
  await tidyRooms(db);
  const { results } = await db
    .prepare(
      "SELECT * FROM rooms WHERE live = 1 AND count > 0 AND kind != 'cowork' AND (event_id IS NULL OR id = (SELECT room_id FROM platform WHERE id = 1)) ORDER BY kind = 'principal' DESC, kind = 'tersaas' DESC, count DESC, updated_at DESC LIMIT 20",
    )
    .all<RoomRow>();
  return results.filter((r) => MAIN_ROOM_OPEN || r.id !== MAIN_ROOM).map(toSummary);
}

async function enter(c: Context<Ctx>, user: User | null, watch: boolean) {
  if (c.req.header("upgrade")?.toLowerCase() !== "websocket") throw nope.bad("aqui só entra WebSocket");
  const room = await findRoom(c.env.DB, c.req.param("id")!);
  // Sala principal fora do ar: só a moderação ainda entra (pelo Call Manager, pra encerrar quem ficou lá).
  if (room.id === MAIN_ROOM && !MAIN_ROOM_OPEN && (!user || user.role === "member"))
    throw nope.gone("a sala principal saiu do ar. bora pra terça de saas!");
  // Sala de evento fica trancada até o admin começar; quem organiza entra antes pra preparar.
  if (room.event_id && (!user || user.role === "member") && (await readPlatform(c.env.DB)).open?.roomId !== room.id)
    throw nope.forbidden("a arena ainda está trancada");
  const banned = user ? await c.env.DB.prepare("SELECT 1 FROM bans WHERE user_id = ?").bind(user.id).first() : null;
  if (banned && !watch) throw nope.forbidden("sua conta está suspensa das salas");
  // Quem foi banido ainda pode assistir, mas entra anônimo: sem falar no chat.
  const headers = new Headers(c.req.raw.headers);
  if (user && !banned) headers.set("x-connect-user", encodeURIComponent(JSON.stringify(toPublic(user))));
  else headers.delete("x-connect-user");
  if (watch) headers.set("x-connect-watch", "1");
  else headers.delete("x-connect-watch");
  headers.set(
    "x-connect-room",
    encodeURIComponent(
      JSON.stringify({ id: room.id, title: room.title, kind: room.kind, hostIds: room.opened_by ? [room.opened_by] : [] }),
    ),
  );
  const keeper = c.env.ROOMS.get(c.env.ROOMS.idFromName(room.id));
  return keeper.fetch(new Request(c.req.raw, { headers }));
}

/** Sala principal fora do ar e ainda com gente: manda todo mundo pra sala de evento ao vivo (terça de saas primeiro). */
function evacuate(c: Context<Ctx>, live: RoomSummary[]) {
  if (MAIN_ROOM_OPEN) return;
  const to = live.find((r) => r.kind === "tersaas") ?? live[0];
  if (!to) return;
  c.executionCtx.waitUntil(
    (async () => {
      const main = await c.env.DB.prepare("SELECT live, count FROM rooms WHERE id = ?")
        .bind(MAIN_ROOM)
        .first<{ live: number; count: number }>();
      if (!main?.live) return;
      await c.env.ROOMS.get(c.env.ROOMS.idFromName(MAIN_ROOM)).fetch("https://room/move", {
        method: "POST",
        body: JSON.stringify({ to: to.id }),
      });
    })().catch((e) => console.error("evacuate", e)),
  );
}

/** Sem login: qualquer um vê quem está ao vivo e assiste a call. */
export const publicRooms = new Hono<Ctx>()
  .get("/", async (c) => {
    const live = await liveRooms(c.env.DB);
    evacuate(c, live);
    if (!MAIN_ROOM_OPEN || live.some((r) => r.id === MAIN_ROOM)) return c.json(live);
    return c.json([toSummary(await findRoom(c.env.DB, MAIN_ROOM)), ...live]);
  })
  .get("/:id", async (c) => c.json(toSummary(await findRoom(c.env.DB, c.req.param("id")))))
  .get("/:id/watch", async (c) => enter(c, (await whoIs(c))?.user ?? null, true));

export const rooms = new Hono<Ctx>()
  .get("/", async (c) => {
    const live = await liveRooms(c.env.DB);
    evacuate(c, live);
    return c.json(live);
  })

  .get("/:id", async (c) => c.json(toSummary(await findRoom(c.env.DB, c.req.param("id")))))

  .delete("/:id", async (c) => {
    const room = await findRoom(c.env.DB, c.req.param("id"));
    ownerOnly(c.get("me"), room.opened_by);
    await c.env.DB.prepare("UPDATE rooms SET live = 0, count = 0, people = '[]', updated_at = 0 WHERE id = ?").bind(room.id).run();
    return c.body(null, 204);
  })

  .get("/:id/ws", async (c) => enter(c, c.get("me"), false));

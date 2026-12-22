import { Hono } from "hono";
import { ROLES, toPublic, WEATHER_IDS, type Member } from "@connect/shared";
import type { Ctx } from "../env";
import { nope } from "../lib/errors";
import { closeStage, commandRoom, readPlatform } from "../lib/platform";
import { iso, toUser, type UserRow } from "../lib/rows";
import { nextStart, type EventRow } from "../lib/slots";
import { maybe, pick, text } from "../lib/validate";

/** Sem login: o clima do coliseu e se tem evento aberto. */
export const publicPlatform = new Hono<Ctx>().get("/", async (c) => c.json(await readPlatform(c.env.DB)));

/** A tela do administrador: abrir e encerrar o evento, o clima e as pessoas. */
export const admin = new Hono<Ctx>()
  .use("*", async (c, next) => {
    if (c.get("me").role !== "admin") throw nope.forbidden("essa área é só da administração");
    await next();
  })

  .put("/weather", async (c) => {
    const { weather } = await c.req.json<{ weather?: unknown }>();
    const next = weather === null ? null : pick(weather, WEATHER_IDS, "clima");
    await c.env.DB.prepare("UPDATE platform SET weather = ? WHERE id = 1").bind(next).run();
    return c.json(await readPlatform(c.env.DB));
  })

  .post("/stage", async (c) => {
    const eventId = text((await c.req.json<{ eventId?: unknown }>()).eventId, 40, "evento");
    const event = await c.env.DB.prepare("SELECT * FROM events WHERE id = ?").bind(eventId).first<EventRow>();
    if (!event) throw nope.gone("evento não encontrado");
    const { open } = await readPlatform(c.env.DB);
    if (open && open.roomId !== event.room_id) throw nope.taken("já tem um evento aberto. encerra ele primeiro");
    if (!open)
      await c.env.DB.prepare("UPDATE platform SET room_id = ?, title = ?, starts_at = ?, opened_at = ? WHERE id = 1")
        .bind(event.room_id, event.title, nextStart(event), Date.now())
        .run();
    return c.json(await readPlatform(c.env.DB));
  })

  .delete("/stage", async (c) => {
    const { open } = await readPlatform(c.env.DB);
    if (open) {
      // Tranca antes de tirar as pessoas: quem tentar voltar na hora já encontra a porta fechada.
      await closeStage(c.env.DB, open.roomId);
      await commandRoom(c.env, open.roomId, toPublic(c.get("me")), { t: "end" });
    }
    return c.json(await readPlatform(c.env.DB));
  })

  .get("/people", async (c) => {
    const q = maybe(c.req.query("q"), 60)?.toLowerCase() ?? "";
    const [total, { results }] = await Promise.all([
      c.env.DB.prepare("SELECT COUNT(*) AS n FROM users").first<{ n: number }>(),
      c.env.DB.prepare(
        `SELECT u.*, b.user_id IS NOT NULL AS banned FROM users u LEFT JOIN bans b ON b.user_id = u.id
         WHERE ?1 = '' OR instr(lower(u.name), ?1) OR instr(lower(u.handle), ?1) OR instr(lower(COALESCE(u.email, '')), ?1)
         ORDER BY u.role = 'admin' DESC, u.role = 'moderator' DESC, u.role = 'host' DESC, u.joined_at DESC LIMIT 60`,
      )
        .bind(q)
        .all<UserRow & { banned: number }>(),
    ]);
    const people: Member[] = results.map((r) => ({
      user: toPublic(toUser(r)),
      email: r.email,
      joinedAt: iso(r.joined_at),
      banned: !!r.banned,
    }));
    return c.json({ total: total?.n ?? 0, people });
  })

  .patch("/people/:id", async (c) => {
    const id = c.req.param("id");
    if (id === c.get("me").id) throw nope.bad("você não pode mudar o seu próprio acesso");
    const body = await c.req.json<{ role?: unknown; banned?: unknown }>();
    const who = await c.env.DB.prepare("SELECT role FROM users WHERE id = ?").bind(id).first<{ role: string }>();
    if (!who) throw nope.gone("essa pessoa não existe");
    if (body.role !== undefined)
      await c.env.DB.prepare("UPDATE users SET role = ? WHERE id = ?")
        .bind(pick(body.role, ROLES, "função"), id)
        .run();
    if (body.banned === true) {
      if (who.role !== "member") throw nope.bad("tira a função dessa pessoa antes de banir");
      await c.env.DB.prepare("INSERT OR REPLACE INTO bans (user_id, by_id, at) VALUES (?, ?, ?)")
        .bind(id, c.get("me").id, Date.now())
        .run();
      const { open } = await readPlatform(c.env.DB);
      if (open) await commandRoom(c.env, open.roomId, toPublic(c.get("me")), { t: "ban", userId: id });
    }
    if (body.banned === false) await c.env.DB.prepare("DELETE FROM bans WHERE user_id = ?").bind(id).run();
    return c.body(null, 204);
  });

import { Hono } from "hono";
import type { MiddlewareHandler } from "hono";
import { type PublicUser } from "@connect/shared";
import type { Ctx } from "../env";
import { nope } from "../lib/errors";
import { usersById } from "../lib/rows";

const moderatorOnly: MiddlewareHandler<Ctx> = async (c, next) => {
  const role = c.get("me").role;
  if (role !== "moderator" && role !== "admin") throw nope.forbidden("essa área é da moderação");
  await next();
};

export interface BanEntry {
  user: PublicUser;
  by: PublicUser | null;
  at: number;
}

/** Ferramentas de quem modera: lista de banidos e desbanir. */
export const moderation = new Hono<Ctx>()
  .use("*", moderatorOnly)
  .get("/bans", async (c) => {
    const { results } = await c.env.DB.prepare("SELECT user_id, by_id, at FROM bans ORDER BY at DESC LIMIT 100").all<{
      user_id: string;
      by_id: string;
      at: number;
    }>();
    const users = await usersById(
      c.env.DB,
      results.flatMap((r) => [r.user_id, r.by_id]),
    );
    const bans: BanEntry[] = results.flatMap((r) => {
      const user = users.get(r.user_id);
      return user ? [{ user, by: users.get(r.by_id) ?? null, at: r.at }] : [];
    });
    return c.json(bans);
  })
  .delete("/bans/:userId", async (c) => {
    await c.env.DB.prepare("DELETE FROM bans WHERE user_id = ?").bind(c.req.param("userId")).run();
    return c.body(null, 204);
  });

export interface AdminPerson {
  user: PublicUser;
  email: string | null;
  banned: boolean;
}

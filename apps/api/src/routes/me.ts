import { Hono } from "hono";
import { readOutfit } from "@connect/shared";
import { CLAYS } from "../auth/routes";
import type { Ctx } from "../env";
import { nope } from "../lib/errors";
import { pick, text } from "../lib/validate";

/** O perfil: nome, cor e personagem. `outfit: null` volta pra foto. */
export const meRoutes = new Hono<Ctx>().patch("/", async (c) => {
  const me = c.get("me");
  const body = await c.req.json<{ name?: unknown; clay?: unknown; outfit?: unknown }>();
  const name = text(body.name, 40, "nome");
  if (name.length < 2) throw nope.bad("esse nome é curtinho demais");
  const clay = pick(body.clay, CLAYS, "cor");
  const outfit = body.outfit === null ? null : readOutfit(body.outfit);
  if (body.outfit !== null && !outfit) throw nope.bad("esse personagem não existe");
  await c.env.DB.prepare("UPDATE users SET name = ?, clay = ?, outfit = ? WHERE id = ?")
    .bind(name, clay, outfit && JSON.stringify(outfit), me.id)
    .run();
  return c.json({ ...me, name, clay, outfit });
});

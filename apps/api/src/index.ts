import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { Ctx, Env } from "./env";
import { door } from "./auth/routes";
import { signedIn, whoIs } from "./auth/sessions";
import { Oops } from "./lib/errors";
import { sfu, watchOnly } from "./realtime/sfu";
import { og } from "./routes/og";
import { moderation } from "./routes/moderation";
import { admin, publicPlatform } from "./routes/admin";
import { events, publicEvents } from "./routes/events";
import { meRoutes } from "./routes/me";
import { notices } from "./routes/notices";
import { publicPeople } from "./routes/people";
import { preview, projects } from "./routes/projects";
import { publicRecordings, recordings } from "./routes/recordings";
import { publicRooms, rooms } from "./routes/rooms";
import { publicDonate, roomDonations } from "./routes/donate";
import { roomDeck } from "./routes/deck";
import { publicWall, wall } from "./routes/wall";
import { uploads } from "./routes/uploads";
import { sweep } from "./cleanup";
import { secureHeaders } from "./lib/headers";
import { sameOrigin } from "./lib/origin";

export { RoomKeeper } from "./realtime/keeper";

const api = new Hono<Ctx>()
  .use("*", sameOrigin)
  .route("/auth", door)
  .route("/uploads", uploads)
  .route("/public/donate", publicDonate)
  .route("/public/rooms", publicRooms)
  .route("/public/events", publicEvents)
  .route("/public/recordings", publicRecordings)
  .route("/public/people", publicPeople)
  .route("/public/platform", publicPlatform)
  .route("/public/wall", publicWall)
  .use("*", signedIn)
  .route("/admin", admin)
  .route("/me", meRoutes)
  .route("/moderation", moderation)
  .route("/rooms", rooms)
  .route("/rooms", roomDonations)
  .route("/rooms", roomDeck)
  .route("/events", events)
  .route("/projects", projects)
  .route("/preview", preview)
  .route("/recordings", recordings)
  .route("/notices", notices)
  .route("/wall", wall);

const app = new Hono<Ctx>()
  .use("*", secureHeaders)
  .route("/api", api)
  .route("/", og)
  .use("/partytracks/*", sameOrigin)
  .all("/partytracks/*", async (c) => ((await whoIs(c)) ? sfu(c.env, c.req.raw) : watchOnly(c.env, c.req.raw)))
  .onError((err, c) => {
    if (err instanceof Oops) return c.json({ error: err.said }, err.status);
    if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
    if (err instanceof SyntaxError) return c.json({ error: "esse pedido veio torto" }, 400);
    console.error("[api]", err);
    return c.json({ error: "algo deu errado do nosso lado. tenta de novo?" }, 500);
  })
  .notFound((c) => c.json({ error: "isso não existe por aqui" }, 404));

export default {
  fetch: app.fetch,
  scheduled: (_event, env, ctx) => ctx.waitUntil(sweep(env)),
} satisfies ExportedHandler<Env>;

import { Hono } from "hono";
import { hosts } from "@connect/shared";
import type { Ctx } from "../env";
import { id } from "../lib/ids";
import { bucket, nope } from "../lib/errors";
import { findRoom } from "../lib/rooms";
import { chargeUpload, sniffs } from "./uploads";

const MAX = 20 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/mp4": "m4a",
  "audio/aac": "aac",
};

/** Música de fundo própria pro deck do Call Manager (só a moderação da sala sobe). */
export const roomDeck = new Hono<Ctx>().post("/:id/music", async (c) => {
  const room = await findRoom(c.env.DB, c.req.param("id"));
  if (!hosts(c.get("me"), { hostIds: room.opened_by ? [room.opened_by] : [] })) throw nope.forbidden("isso é da moderação da sala");
  const type = (c.req.header("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = TYPES[type];
  if (!ext) throw nope.bad("manda um arquivo de áudio (mp3, ogg, wav, m4a)");
  const size = Number(c.req.header("content-length") ?? 0);
  if (size > MAX) throw nope.bad("arquivo grande demais (máx. 20 MB)");
  const body = await c.req.arrayBuffer();
  if (!body.byteLength || body.byteLength > MAX) throw nope.bad("arquivo grande demais (máx. 20 MB)");
  if (!sniffs(body, ext)) throw nope.bad("esse arquivo não é o áudio que diz ser");
  await chargeUpload(c.env, c.get("me").id, body.byteLength);
  const key = `music/${id("mus")}.${ext}`;
  await bucket(c.env).put(key, body, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  return c.json({ url: `/api/uploads/${key}` });
});

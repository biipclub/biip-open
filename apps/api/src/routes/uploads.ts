import { Hono } from "hono";
import type { Ctx, Env } from "../env";
import { id } from "../lib/ids";
import { bucket, nope } from "../lib/errors";

const MAX = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif" };
/**
 * Só o que é público de propósito sai por aqui: imagens e áudio numa pasta de um nível só.
 * Gravação (`tapes/`) e vídeo de aula (`course/<aula>/…`) ficam de fora: só saem pelas rotas que checam assinatura.
 */
const PUBLIC = /^(avatars|blog|donations|course|shots|music)\/[\w-]+\.(webp|jpg|png|gif|mp3|ogg|wav|m4a|aac)$/;

export const isPublicKey = (key: string) => PUBLIC.test(key);

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
/** Assinatura dos primeiros bytes de cada formato aceito: o tipo declarado pelo cliente não vale sozinho. */
const SIGNATURES: Record<string, (b: Uint8Array) => boolean> = {
  webp: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP",
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => ascii(b, 0, 8) === "\x89PNG\r\n\x1a\n",
  gif: (b) => ascii(b, 0, 6) === "GIF87a" || ascii(b, 0, 6) === "GIF89a",
  mp3: (b) => ascii(b, 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0),
  ogg: (b) => ascii(b, 0, 4) === "OggS",
  wav: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WAVE",
  m4a: (b) => ascii(b, 4, 8) === "ftyp",
  aac: (b) => b[0] === 0xff && (b[1] & 0xf6) === 0xf0,
};

/** Os bytes batem com a extensão que vai pro bucket? */
export const sniffs = (body: ArrayBuffer, ext: string) => !!SIGNATURES[ext]?.(new Uint8Array(body, 0, Math.min(16, body.byteLength)));

const HOUR = 3_600_000;
const UPLOADS_PER_HOUR = 30;
const BYTES_PER_DAY = 200 * 1024 * 1024;

/**
 * Cota de quem sobe arquivo logado: no máximo 30 envios por hora e 200 MB por dia. Confere e registra num comando
 * só, então envios em paralelo não passam do teto. Chame antes de gravar no bucket.
 */
export async function chargeUpload(env: Env, userId: string, bytes: number) {
  const now = Date.now();
  const charged = await env.DB.prepare(
    `INSERT INTO upload_log (user_id, bytes, at) SELECT ?1, ?2, ?3
     WHERE (SELECT COUNT(*) FROM upload_log WHERE user_id = ?1 AND at > ?4) < ?5
       AND (SELECT COALESCE(SUM(bytes), 0) FROM upload_log WHERE user_id = ?1 AND at > ?6) + ?2 <= ?7
     RETURNING rowid`,
  )
    .bind(userId, bytes, now, now - HOUR, UPLOADS_PER_HOUR, now - 24 * HOUR, BYTES_PER_DAY)
    .first();
  if (!charged) throw nope.slow("muitos arquivos enviados por agora. tenta de novo daqui a pouco");
}

export async function putImage(env: Env, folder: string, body: ArrayBuffer, type: string) {
  const ext = TYPES[type];
  if (!ext) throw nope.bad("só imagem: webp, jpg, png ou gif");
  if (!sniffs(body, ext)) throw nope.bad("esse arquivo não é a imagem que diz ser");
  const key = `${folder}/${id("img")}.${ext}`;
  await bucket(env).put(key, body, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  return `/api/uploads/${key}`;
}

export async function putDataUrl(env: Env, folder: string, dataUrl: string) {
  const m = /^data:(image\/[a-z]+);base64,(.+)$/.exec(dataUrl);
  if (!m) throw nope.bad("essa foto não veio direito");
  const bytes = Uint8Array.from(atob(m[2]), (ch) => ch.charCodeAt(0));
  if (bytes.byteLength > MAX) throw nope.bad("foto grande demais");
  return putImage(env, folder, bytes.buffer, m[1]);
}

export const uploads = new Hono<Ctx>().get("/*", async (c) => {
  const key = c.req.path.replace(/^\/api\/uploads\//, "");
  if (!isPublicKey(key)) throw nope.gone("essa imagem sumiu");
  const file = await bucket(c.env).get(key);
  if (!file) throw nope.gone("essa imagem sumiu");
  const headers = new Headers();
  file.writeHttpMetadata(headers);
  headers.set("etag", file.httpEtag);
  headers.set("x-content-type-options", "nosniff");
  return new Response(file.body, { headers });
});

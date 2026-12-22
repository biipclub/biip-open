import { Hono, type Context } from "hono";
import { isEmail, safePath } from "@connect/shared";
import type { User } from "@connect/shared";
import type { Ctx, Env } from "../env";
import { id, same, sha256 } from "../lib/ids";
import { nope } from "../lib/errors";
import { toUser, type UserRow } from "../lib/rows";
import { text } from "../lib/validate";
import { trackLoginCodeSent, trackLoginCompleted } from "../lib/posthog";
import { sendCode, sendLockNotice } from "./mail";
import { closeSession, openSession, signedIn, whoIs } from "./sessions";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const CODE_LIFE = 10 * MINUTE;
const SENDS_PER_HOUR = 5;
const SENDS_PER_IP = 12;
const TRIES = 5;
const MISSES_PER_EMAIL = 15;
const MISSES_PER_IP = 30;
/** Teto do club inteiro: alto, pra uma enxurrada não travar o login de todo mundo, mas existe. */
const MISSES_GLOBAL = 5000;
export const CLAYS = ["mustard", "coral", "sage", "sky", "ember", "lilac", "rose"] as const;
const POSES = ["waving", "phone", "magnifier", "writing", "highfive", "walking", "celebrating", "thinking"] as const;

const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const admins = (env: Env) =>
  new Set(
    env.ADMINS.split(",")
      .map((l) => l.trim().toLowerCase())
      .filter(Boolean),
  );
const originOf = (c: Context<Ctx>) => c.env.APP_URL ?? new URL(c.req.url).origin;

const emailOf = (v: unknown) => {
  const email = text(v, 254, "email").toLowerCase();
  if (!isEmail(email)) throw nope.bad("esse email não parece certo");
  return email;
};
const sixDigits = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
const codeHash = (email: string, code: string) => sha256(`${email}:${code}`);

const plain = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 22);

async function freeHandle(db: D1Database, seed: string) {
  const base = seed.replace(/[^a-z0-9_-]/g, "").slice(0, 22) || "founder";
  for (let n = 1; ; n++) {
    const handle = n === 1 ? base : `${base}${n}`;
    if (!(await db.prepare("SELECT 1 FROM users WHERE handle = ?").bind(handle).first())) return handle;
  }
}

type Fresh = Pick<UserRow, "github_id" | "github" | "email" | "name" | "avatar_url" | "bio" | "role">;

async function create(env: Env, seed: string, fields: Fresh) {
  const row: UserRow = {
    id: id("u"),
    ...fields,
    handle: await freeHandle(env.DB, seed),
    clay: any(CLAYS),
    pose: any(POSES),
    outfit: null,
    onboarded: 0,
    joined_at: Date.now(),
  };
  await env.DB.prepare(
    "INSERT INTO users (id, github_id, github, email, handle, name, avatar_url, clay, pose, role, bio, onboarded, joined_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(
      row.id,
      row.github_id,
      row.github,
      row.email,
      row.handle,
      row.name,
      row.avatar_url,
      row.clay,
      row.pose,
      row.role,
      row.bio,
      row.onboarded,
      row.joined_at,
    )
    .run();
  return row;
}

export async function byEmail(env: Env, email: string, name?: string | null): Promise<User> {
  const found = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email).first<UserRow>();
  const nice = name?.trim().slice(0, 40) || null;
  if (found) {
    if (nice && !found.onboarded && nice !== found.name) {
      await env.DB.prepare("UPDATE users SET name = ? WHERE id = ?").bind(nice, found.id).run();
      return toUser({ ...found, name: nice });
    }
    return toUser(found);
  }
  const local = email.split("@")[0];
  const seed = plain(nice || local);
  return toUser(
    await create(env, seed || local, {
      github_id: null,
      github: null,
      email,
      name: nice || local,
      avatar_url: null,
      bio: "",
      role: admins(env).has(email) ? "admin" : "member",
    }),
  );
}

interface CodeRow {
  hash: string;
  expires_at: number;
  tries: number;
  sent_at: number;
  sends: number;
  window_at: number;
}

export const door = new Hono<Ctx>()
  .get("/session", async (c) => c.json(await whoIs(c)))

  .post("/email", async (c) => {
    const body = await c.req.json<{ email?: unknown; name?: unknown }>();
    const email = emailOf(body.email);
    if (body.name != null && String(body.name).trim()) text(body.name, 40, "nome");
    const ip = c.req.header("cf-connecting-ip") ?? "local";
    const now = Date.now();

    const knocks = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM knocks WHERE ip = ? AND at > ?")
      .bind(ip, now - HOUR)
      .first<{ n: number }>();
    if ((knocks?.n ?? 0) >= SENDS_PER_IP) throw nope.slow("muitos códigos pedidos daqui. tenta daqui a pouco");

    const last = await c.env.DB.prepare("SELECT * FROM codes WHERE email = ?").bind(email).first<CodeRow>();
    if (last && now - last.sent_at < MINUTE) throw nope.slow("já mandamos um código. espera um minutinho pra pedir outro");
    const fresh = !last || now - last.window_at > HOUR;
    const sends = fresh ? 1 : last.sends + 1;
    if (sends > SENDS_PER_HOUR) throw nope.slow("muitos códigos pra esse email. tenta daqui a pouco");

    const code = sixDigits();
    await sendCode(c.env, email, code, originOf(c));
    await c.env.DB.batch([
      c.env.DB.prepare(
        "INSERT INTO codes (email, hash, expires_at, tries, sent_at, sends, window_at) VALUES (?, ?, ?, 0, ?, ?, ?) ON CONFLICT (email) DO UPDATE SET hash = excluded.hash, expires_at = excluded.expires_at, tries = 0, sent_at = excluded.sent_at, sends = excluded.sends, window_at = excluded.window_at",
      ).bind(email, await codeHash(email, code), now + CODE_LIFE, now, sends, fresh ? now : last.window_at),
      c.env.DB.prepare("INSERT INTO knocks (ip, at) VALUES (?, ?)").bind(ip, now),
    ]);
    c.executionCtx.waitUntil(trackLoginCodeSent(c.env, email));
    return c.body(null, 204);
  })

  .post("/email/code", async (c) => {
    const body = await c.req.json<{ email?: unknown; code?: unknown; next?: unknown; name?: unknown }>();
    const email = emailOf(body.email);
    const code = text(body.code, 12, "código").replace(/\D/g, "");
    const name = body.name != null && String(body.name).trim() ? text(body.name, 40, "nome") : null;
    const ip = c.req.header("cf-connecting-ip") ?? "local";
    const now = Date.now();
    // Reserva a tentativa antes de conferir, num comando só: o teto por email, por IP e global vale mesmo com
    // pedidos em paralelo. Acerto (ou email sem código) devolve a reserva; erro fica contando na janela.
    const charge = await c.env.DB.prepare(
      `INSERT INTO code_misses (email, ip, at) SELECT ?1, ?2, ?3
       WHERE (SELECT COUNT(*) FROM code_misses WHERE email = ?1 AND at > ?4) < ?5
         AND (SELECT COUNT(*) FROM code_misses WHERE ip = ?2 AND at > ?4) < ?6
         AND (SELECT COUNT(*) FROM code_misses WHERE at > ?4) < ?7
       RETURNING rowid`,
    )
      .bind(email, ip, now, now - HOUR, MISSES_PER_EMAIL, MISSES_PER_IP, MISSES_GLOBAL)
      .first<{ rowid: number }>();
    if (!charge) throw nope.slow("muitos códigos errados. espera um pouco antes de tentar de novo");
    const refund = () => c.env.DB.prepare("DELETE FROM code_misses WHERE rowid = ?").bind(charge.rowid).run();
    // Gasta a tentativa e lê o hash num comando só: pedidos em paralelo não reaproveitam a mesma tentativa.
    const row = await c.env.DB.prepare(
      "UPDATE codes SET tries = tries + 1 WHERE email = ? AND tries < ? AND expires_at >= ? RETURNING hash, tries",
    )
      .bind(email, TRIES, now)
      .first<Pick<CodeRow, "hash" | "tries">>();
    if (!row) {
      await refund();
      const left = await c.env.DB.prepare("SELECT expires_at FROM codes WHERE email = ?").bind(email).first<CodeRow>();
      throw nope.bad(!left || left.expires_at < now ? "esse código expirou. pede outro" : "foram muitas tentativas. pede outro código");
    }
    if (code.length !== 6 || !same(await codeHash(email, code), row.hash)) {
      // O erro que fecha a janela avisa o dono, uma vez: só a reserva que ficou em 15º lugar manda o email.
      const rank = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM code_misses WHERE email = ? AND at > ? AND rowid <= ?")
        .bind(email, now - HOUR, charge.rowid)
        .first<{ n: number }>();
      if (rank?.n === MISSES_PER_EMAIL) c.executionCtx.waitUntil(sendLockNotice(c.env, email, originOf(c)).catch(() => {}));
      throw nope.bad(row.tries >= TRIES ? "código errado de novo. pede outro" : "código errado. confere o email");
    }
    await refund();
    await c.env.DB.prepare("DELETE FROM codes WHERE email = ?").bind(email).run();
    const user = await byEmail(c.env, email, name);
    await openSession(c, user.id);
    c.executionCtx.waitUntil(
      trackLoginCompleted(c.env, user.id, { method: "email", email: user.email, handle: user.handle, name: user.name }),
    );
    return c.json({ next: safePath(body.next), user });
  })

  /** O onboarding inteiro: a pessoa diz o nome. O @ do primeiro acesso veio do email, então troca pelo nome. */
  .post("/name", signedIn, async (c) => {
    const me = c.get("me");
    const name = text((await c.req.json<{ name?: unknown }>()).name, 40, "nome");
    if (name.length < 2) throw nope.bad("esse nome é curtinho demais");
    const handle = me.onboarded ? me.handle : await freeHandle(c.env.DB, plain(name));
    await c.env.DB.prepare("UPDATE users SET name = ?, handle = ?, onboarded = 1 WHERE id = ?").bind(name, handle, me.id).run();
    return c.json({ ...me, name, handle, onboarded: true });
  })

  .post("/logout", async (c) => {
    await closeSession(c);
    return c.body(null, 204);
  });

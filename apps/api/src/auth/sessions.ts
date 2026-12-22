import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { watches, type Session, type User } from "@connect/shared";
import type { Ctx } from "../env";
import { sha256, token } from "../lib/ids";
import { nope } from "../lib/errors";
import { toUser, type UserRow } from "../lib/rows";

const COOKIE = "biip_session";
const MONTH = 30 * 86_400_000;

export async function openSession(c: Context<Ctx>, userId: string) {
  const raw = token();
  const expires = Date.now() + MONTH;
  await c.env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(raw), userId, expires)
    .run();
  setCookie(c, COOKIE, raw, {
    httpOnly: true,
    secure: new URL(c.req.url).protocol === "https:",
    sameSite: "Lax",
    path: "/",
    expires: new Date(expires),
  });
  return MONTH / 1000;
}

export async function closeSession(c: Context<Ctx>) {
  const raw = getCookie(c, COOKIE);
  if (raw)
    await c.env.DB.prepare("DELETE FROM sessions WHERE id = ?")
      .bind(await sha256(raw))
      .run();
  deleteCookie(c, COOKIE, { path: "/" });
}

const GRACE = 3 * 86_400_000;
// Assinatura antiga (selo de assinante na call): vale até o fim + 3 dias de carência.
const CUTOFF = `CAST(strftime('%s','now') AS INTEGER)*1000 - ${GRACE}`;
export const PAID = `(EXISTS (SELECT 1 FROM subscriptions b WHERE b.email = u.email AND b.status = 'ACTIVE' AND (b.expires_at IS NULL OR b.expires_at > ${CUTOFF})) OR EXISTS (SELECT 1 FROM membership_orders p WHERE p.user_id = u.id AND p.method = 'pix' AND p.status = 'PAID' AND p.access_until > ${CUTOFF}))`;
export async function whoIs(c: Context<Ctx>): Promise<Session | null> {
  const raw = getCookie(c, COOKIE);
  if (!raw) return null;
  const row = await c.env.DB.prepare(
    "SELECT u.*, s.expires_at AS until FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND s.expires_at > ?",
  )
    .bind(await sha256(raw), Date.now())
    .first<UserRow & { until: number }>();
  if (!row) return null;
  // Quem entrou tem acesso a tudo: não tem mais assinatura.
  return {
    user: { ...toUser(row, "full"), hasActiveSubscription: true },
    expiresIn: Math.floor((row.until - Date.now()) / 1000),
    join: null,
    whatsapp: c.env.WHATSAPP_GROUP_URL ?? null,
  };
}

export const signedIn: MiddlewareHandler<Ctx> = async (c, next) => {
  const session = await whoIs(c);
  if (!session) throw nope.who();
  c.set("me", session.user);
  await next();
};

export const full: MiddlewareHandler<Ctx> = async (c, next) => {
  if (c.get("me").access !== "full") throw nope.forbidden("isso é pra quem assina o biip club");
  await next();
};

export const paidSubscriber: MiddlewareHandler<Ctx> = async (c, next) => {
  if (!watches(c.get("me"))) throw nope.forbidden("esse recurso é exclusivo para assinantes ativos do biip club");
  await next();
};

export const hostOnly = (me: User) => {
  if (me.role === "member") throw nope.forbidden("só quem apresenta as terças pode fazer isso");
};

export const ownerOnly = (me: User, ownerId: string | null) => {
  if (me.id !== ownerId && me.role !== "admin") throw nope.forbidden("isso não é seu");
};

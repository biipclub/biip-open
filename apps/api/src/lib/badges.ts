import { dayStreakFrom, EVENT_BADGES, monthsSince, subBadge, weekStart, WEIGHTS, type Badge } from "@connect/shared";
import { PAID } from "../auth/sessions";

/** Dias seguidos aparecendo em sala pra acender o 🔥. */
const STREAK_DAYS = 3;

/** Donos dos 3 projetos mais pontuados da semana, na ordem do pódio. */
export async function topOwners(db: D1Database): Promise<string[]> {
  const from = weekStart().getTime();
  const [stars, pitches] = await db.batch<{ owner: string; n: number; pts?: number }>([
    db
      .prepare(
        "SELECT p.owner_id AS owner, COUNT(*) AS n FROM stars s JOIN projects p ON p.id = s.project_id WHERE s.at >= ? GROUP BY p.owner_id",
      )
      .bind(from),
    db
      .prepare(
        "SELECT p.owner_id AS owner, COUNT(*) AS n, SUM(pi.points) AS pts FROM pitches pi JOIN projects p ON p.id = pi.project_id WHERE pi.at >= ? GROUP BY p.owner_id",
      )
      .bind(from),
  ]);
  const score = new Map<string, number>();
  for (const r of stars.results) score.set(r.owner, (score.get(r.owner) ?? 0) + r.n * WEIGHTS.star);
  for (const r of pitches.results)
    score.set(r.owner, (score.get(r.owner) ?? 0) + (r.pts ?? 0) * WEIGHTS.votePoint + r.n * WEIGHTS.presentation);
  return [...score.entries()]
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([owner]) => owner);
}

/**
 * Meses como assinante, contando desde a primeira cobrança paga (cartão, Pix, grupo ou cortesia).
 * Só vale enquanto a assinatura está ativa — quem cancelou perde o selo.
 */
export async function subscriberMonths(db: D1Database, userId: string): Promise<number | null> {
  const row = await db
    .prepare(
      `SELECT ${PAID} AS paid, (
         SELECT MIN(t) FROM (
           SELECT COALESCE(s.started_at, s.updated_at) AS t FROM subscriptions s
             WHERE s.email = u.email AND s.email <> '' AND s.status IN ('ACTIVE', 'CANCELLED')
           UNION ALL
           SELECT paid_at FROM membership_orders o WHERE o.user_id = u.id AND o.status = 'PAID' AND o.paid_at IS NOT NULL
         )
       ) AS since
       FROM users u WHERE u.id = ?`,
    )
    .bind(userId)
    .first<{ paid: number; since: number | null }>();
  return row?.paid && row.since ? monthsSince(row.since) : null;
}

export async function isDev(db: D1Database, userId: string) {
  const row = await db.prepare("SELECT dev FROM users WHERE id = ?").bind(userId).first<{ dev: number }>();
  return !!row?.dev;
}

export async function isHost(db: D1Database, userId: string) {
  const row = await db.prepare("SELECT role FROM users WHERE id = ?").bind(userId).first<{ role: string }>();
  return row?.role === "host";
}

export async function eventBadges(db: D1Database, userId: string): Promise<Badge[]> {
  const events = Object.keys(EVENT_BADGES);
  if (!events.length) return [];
  const { results } = await db
    .prepare(`SELECT event_id FROM presence_stickers WHERE user_id = ? AND event_id IN (${events.map(() => "?").join(", ")})`)
    .bind(userId, ...events)
    .all<{ event_id: string }>();
  return results.map((r) => EVENT_BADGES[r.event_id]);
}

export async function badgesOf(db: D1Database, userId: string, top: string[]): Promise<Badge[]> {
  const badges: Badge[] = [];
  const podium = top.indexOf(userId);
  if (podium >= 0) badges.push(`top${podium + 1}` as Badge);
  const [{ results }, months, dev, events, host] = await Promise.all([
    db.prepare("SELECT day FROM presence WHERE user_id = ?").bind(userId).all<{ day: number }>(),
    subscriberMonths(db, userId),
    isDev(db, userId),
    eventBadges(db, userId),
    isHost(db, userId),
  ]);
  if (dayStreakFrom(results.map((r) => r.day)) >= STREAK_DAYS) badges.push("streak");
  if (months) badges.push(subBadge(months));
  if (dev) badges.push("dev");
  if (!host) badges.push(...events);
  return badges;
}

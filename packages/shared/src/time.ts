const BRT = -3 * 3600_000;
const DAY = 86_400_000;

const wall = (t: number) => new Date(t + BRT);

export function weekEnd(t: number | Date = Date.now()): Date {
  const ms = typeof t === "number" ? t : t.getTime();
  const w = wall(ms);
  const toSunday = (7 - w.getUTCDay()) % 7;
  const end = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() + toSunday, 23, 59, 59);
  return new Date(end - BRT);
}

function nextAt(day: number, hour: number, minute = 0, t: number = Date.now()): Date {
  const w = wall(t);
  let at = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate(), hour, minute) - BRT;
  const ahead = (day - w.getUTCDay() + 7) % 7;
  at += ahead * DAY;
  if (at <= t) at += 7 * DAY;
  return new Date(at);
}

export const nextTersaas = (t?: number) => nextAt(2, 19, 0, t);
export const nextFritada = (t?: number) => nextAt(6, 17, 0, t);

export function weekStart(t: number = Date.now()): Date {
  const w = wall(t);
  const back = (w.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() - back) - BRT);
}

export function monthStart(t: number = Date.now()): Date {
  const w = wall(t);
  return new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), 1) - BRT);
}

export function dayStart(t: number = Date.now()): Date {
  const w = wall(t);
  return new Date(Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate()) - BRT);
}

/** Dias consecutivos de presença, contando a partir de hoje (ou ontem, se hoje ainda não apareceu). */
export function dayStreakFrom(days: Iterable<number>, now: number = Date.now()): number {
  const seen = new Set(days);
  let at = dayStart(now).getTime();
  if (!seen.has(at)) at -= DAY;
  let n = 0;
  while (seen.has(at)) {
    n++;
    at -= DAY;
  }
  return n;
}

export function streakFrom(weeks: Iterable<number>, now: number = Date.now()): number {
  const seen = new Set(weeks);
  const week = 7 * DAY;
  let at = weekStart(now).getTime();
  if (!seen.has(at)) at -= week;
  let n = 0;
  while (seen.has(at)) {
    n++;
    at -= week;
  }
  return n;
}

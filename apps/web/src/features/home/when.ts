import type { ConnectEvent } from "@connect/shared";
import { day, hm, weekdayOf } from "../../lib/format";

export const endOf = (e: ConnectEvent) => Date.parse(e.startsAt) + e.duration * 60_000;

export const whenOf = (e: ConnectEvent) => `${weekdayOf(e.startsAt)}, ${day(e.startsAt)} às ${hm(e.startsAt)}`;

/** Quanto falta: dias e horas de longe, segundos na última hora. */
export function leftUntil(at: string, now: number) {
  const s = Math.max(0, Math.ceil((Date.parse(at) - now) / 1000));
  const d = Math.floor(s / 86_400);
  const h = Math.floor((s % 86_400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}min`;
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

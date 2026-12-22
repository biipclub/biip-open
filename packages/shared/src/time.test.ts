import { describe, expect, it } from "vitest";
import { average, score } from "./ranking";
import { nextTersaas, streakFrom, weekEnd, weekStart } from "./time";

const brt = (iso: string) => Date.parse(`${iso}-03:00`);

describe("nextTersaas", () => {
  it("lands on Tuesday 19:00 in Brasília", () => {
    expect(nextTersaas(brt("2026-10-26T10:00:00")).getTime()).toBe(brt("2026-10-27T19:00:00"));
  });

  it("skips to next week once the call has started", () => {
    expect(nextTersaas(brt("2026-10-27T19:00:00")).getTime()).toBe(brt("2026-11-03T19:00:00"));
  });
});

describe("week bounds", () => {
  it("starts on Monday and ends Sunday 23:59:59", () => {
    const wednesday = brt("2026-10-28T08:30:00");
    expect(weekStart(wednesday).getTime()).toBe(brt("2026-10-26T00:00:00"));
    expect(weekEnd(wednesday).getTime()).toBe(brt("2026-11-01T23:59:59"));
  });

  it("uses Brasília time, not UTC", () => {
    expect(weekStart(brt("2026-11-01T22:00:00")).getTime()).toBe(brt("2026-10-26T00:00:00"));
  });
});

describe("streakFrom", () => {
  const week = 7 * 86_400_000;
  const now = brt("2026-10-28T12:00:00");
  const thisWeek = weekStart(now).getTime();

  it("counts consecutive weeks back from now", () => {
    expect(streakFrom([thisWeek, thisWeek - week, thisWeek - 2 * week, thisWeek - 4 * week], now)).toBe(3);
  });

  it("does not break the streak before this week's call happens", () => {
    expect(streakFrom([thisWeek - week, thisWeek - 2 * week], now)).toBe(2);
  });

  it("is zero after a missed week", () => {
    expect(streakFrom([thisWeek - 2 * week], now)).toBe(0);
  });
});

describe("ranking", () => {
  it("weights presenting above everything else", () => {
    expect(score(0, 0, 1, 0)).toBeGreaterThan(score(3, 0, 0, 0));
    expect(score(2, 5, 1, 3)).toBe(2 * 3 + 5 + 10 + 3 * 2);
  });

  it("averages votes to one decimal", () => {
    expect(average({})).toBeNull();
    expect(average({ a: 5, b: 4, c: 4 })).toBe(4.3);
  });
});

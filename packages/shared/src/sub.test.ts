import { describe, expect, it } from "vitest";
import { badgeInfo, monthsSince, subBadge, subColor, subMonths } from "./types";

const at = (s: string) => Date.parse(s);

describe("selo de assinante", () => {
  it("conta o mês corrente como o 1º", () => {
    expect(monthsSince(at("2026-10-26"), at("2026-10-26"))).toBe(1);
    expect(monthsSince(at("2026-10-26"), at("2026-11-25"))).toBe(1);
    expect(monthsSince(at("2026-10-26"), at("2026-11-26"))).toBe(2);
    expect(monthsSince(at("2026-01-31"), at("2027-01-31"))).toBe(13);
  });

  it("muda de cor a cada mês e recomeça depois de um ano", () => {
    expect(subColor(1)).not.toBe(subColor(2));
    expect(subColor(13)).toBe(subColor(1));
  });

  it("lê e descreve o selo", () => {
    expect(subMonths(subBadge(7))).toBe(7);
    expect(subMonths("streak")).toBeNull();
    expect(badgeInfo("sub3").says).toBe("Assinante há 3 meses");
  });
});

import { describe, expect, it } from "vitest";
import { Limiter } from "./limit";

describe("Limiter", () => {
  it("libera de novo quando a janela passa", () => {
    const l = new Limiter({ max: 2, ms: 1000 });
    expect([l.take("a", 0), l.take("a", 100), l.take("a", 200)]).toEqual([true, true, false]);
    expect(l.take("b", 200)).toBe(true);
    expect(l.take("a", 1000)).toBe(true);
  });
});

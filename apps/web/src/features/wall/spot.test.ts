import { expect, it } from "vitest";
import { freeSpot } from "./spot";

const size = { width: 210, height: 200 };

it("mural vazio: cola perto de onde a pessoa olha", () => {
  const at = freeSpot([], size, { x: 0, y: 300 });
  expect(at.x).toBe(0);
  expect(Math.abs(at.y + 100 - 300)).toBeLessThanOrEqual(20);
});

it("não cai em cima de um recado que já está lá", () => {
  const staff = { left: -180, top: 60, width: 360, height: 280 };
  const at = freeSpot([staff], size, { x: 0, y: 200 });
  const apart = at.x + 105 <= staff.left || at.x - 105 >= 180 || at.y >= 340 || at.y + 200 <= 60;
  expect(apart).toBe(true);
});

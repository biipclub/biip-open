import { WALL } from "@connect/shared";

export interface Box {
  /** Esquerda e topo, em pixels a partir do meio do topo do mural. */
  left: number;
  top: number;
  width: number;
  height: number;
}

const GAP = 14;

const over = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.left + a.width, b.left + b.width) + GAP - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.top + a.height, b.top + b.height) + GAP - Math.max(a.top, b.top));

/** O lugar mais livre pra um papel novo, de preferência perto de onde a pessoa está olhando. */
export function freeSpot(taken: Box[], size: { width: number; height: number }, eye: { x: number; y: number }) {
  let best = { x: 0, y: 40, cost: Infinity };
  for (let y = 40; y <= WALL.y; y += 40) {
    for (let x = -WALL.x; x <= WALL.x; x += 40) {
      const box = { left: x - size.width / 2, top: y, ...size };
      const far = Math.hypot(x - eye.x, y + size.height / 2 - eye.y);
      // Tampar alguém custa muito mais do que ficar longe.
      const cost = far + taken.reduce((sum, t) => sum + over(box, t), 0) * 5;
      if (cost < best.cost) best = { x, y, cost };
    }
  }
  return { x: best.x, y: best.y };
}

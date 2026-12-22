import { MATERIALS } from "./skin";
import type { Theme } from "./cloth";

const LIFE = 620;

export function burst(x: number, y: number) {
  const id = (document.documentElement.dataset.skin ?? "tarde") as Theme["id"];
  const { main, gold } = MATERIALS[id].looks;
  const colors = [gold.light, gold.face, main.light, main.edge];
  const px = 4;
  const side = 56;
  const canvas = Object.assign(document.createElement("canvas"), { width: side, height: side });
  canvas.ariaHidden = "true";
  canvas.style.cssText = `position:fixed;z-index:9998;pointer-events:none;image-rendering:pixelated;width:${side * px}px;height:${side * px}px;left:${x - (side * px) / 2}px;top:${y - (side * px) / 2}px`;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  const bits = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + Math.random() * 0.4;
    const v = 16 + Math.random() * 20;
    return { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, c: colors[i % colors.length]!, s: Math.random() < 0.35 ? 2 : 1 };
  });
  const began = performance.now();
  requestAnimationFrame(function step(now) {
    const k = Math.max(0, now - began) / LIFE;
    if (k >= 1) return canvas.remove();
    ctx.clearRect(0, 0, side, side);
    const t = k * 0.9;
    for (const b of bits) {
      if (k > 0.6 && Math.random() < k - 0.5) continue;
      ctx.fillStyle = b.c;
      ctx.fillRect(Math.round(side / 2 + b.vx * t), Math.round(side / 2 + b.vy * t + 46 * t * t), b.s, b.s);
    }
    requestAnimationFrame(step);
  });
}

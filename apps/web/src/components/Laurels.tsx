import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { GOLD, outline } from "../features/start/cloth";

const OVER = 3;
const WIDE = 24;
const EDGE = 18;
const GROW = 1100;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (t: number) => 1 - (1 - t) ** 3;

function drawBranch(ctx: CanvasRenderingContext2D, h: number, t: number) {
  const dot = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };
  const foot = h - 5;
  const tip = 13;
  const stem = (y: number) => EDGE - 6 - 3 * Math.sin((Math.PI * (foot - y)) / (foot - tip));

  const leaf = (x: number, y: number, turn: number, long: number, wide: number) => {
    if (long < 1.5) return;
    const [ax, ay] = [Math.sin(turn), -Math.cos(turn)];
    for (let py = -long - 1; py <= long; py++)
      for (let px = -long - 1; px <= long + 1; px++) {
        const along = (px * ax + py * ay) / long;
        const off = px * ay - py * ax;
        if (along < 0 || along > 1 || Math.abs(off) > wide * Math.sin(Math.PI * along) ** 0.6) continue;
        dot(x + px, y + py, off * Math.sign(turn || 1) > 0.4 ? GOLD.light : GOLD.face);
      }
  };

  const grown = ease(t);
  const top = foot - (foot - tip) * grown;
  for (let y = foot; y >= top; y--) dot(stem(y), y, GOLD.shade);
  const count = Math.max(3, Math.round((foot - tip) / 10));
  for (let i = 0; i < count; i++) {
    const at = (i + 0.35) / count;
    const open = ease(clamp((grown - at) * 5));
    const size = open * (1 - 0.3 * at);
    const y = foot - at * (foot - tip);
    leaf(stem(y) - 1, y, -0.75, Math.round(9 * size), 2.3 * size);
    leaf(stem(y) + 1, y - 2, 0.6, Math.round(7 * size), 2 * size);
  }
  const last = ease(clamp((grown - 0.9) * 10));
  leaf(stem(tip), tip, 0.1, Math.round(7 * last), 1.8);
}

export function Laurels() {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion() ?? false;

  useLayoutEffect(() => {
    const el = box.current!;
    const began = performance.now();
    let frame = 0;
    const draw = () => {
      const px = innerWidth < 640 ? 2 : 4;
      const h = Math.round(el.offsetHeight / px) + OVER * 2;
      const t = still ? 1 : clamp((performance.now() - began) / GROW);
      for (const canvas of el.querySelectorAll("canvas")) {
        Object.assign(canvas, { width: WIDE, height: h });
        const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        drawBranch(ctx, h, t);
        const image = ctx.getImageData(0, 0, WIDE, h);
        outline(image);
        ctx.putImageData(image, 0, 0);
        Object.assign(canvas.style, { width: `${WIDE * px}px`, height: `${h * px}px`, top: `${-OVER * px}px` });
        canvas.style[canvas.dataset.side as "left" | "right"] = `${-(px === 2 ? EDGE - 6 : EDGE) * px}px`;
      }
      cancelAnimationFrame(frame);
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [still]);

  return (
    <div ref={box} aria-hidden className="pointer-events-none absolute inset-0 z-10">
      <canvas data-side="left" className="absolute max-w-none" style={{ imageRendering: "pixelated" }} />
      <canvas data-side="right" className="absolute max-w-none -scale-x-100" style={{ imageRendering: "pixelated" }} />
    </div>
  );
}

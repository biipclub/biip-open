import type { WeatherId } from "@connect/shared";
import { useEffect, useRef } from "react";
import { sharp } from "../start/sharp";
import { drawOmen, TALL, UNDER, UNIT, WIDE } from "./omens";

const FRAME = 1000 / 30;
const IN = 620;
const SHOW = 1100;
const OUT = 420;

export function Omen({
  mood,
  on,
  kick,
  half,
  tall,
  side,
  scale,
  bars,
  open = false,
}: {
  mood: WeatherId;
  on: boolean;
  kick: number;
  half: number;
  tall: number;
  side: number;
  scale: number;
  bars?: [string, string, string];
  open?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wish = useRef({ on, kicked: -1e6 });
  const wake = useRef<(() => void) | null>(null);
  const r = half / UNIT;
  const h = tall / UNIT;
  const w = Math.ceil((r * 2 * WIDE) / 2) * 2;
  const high = Math.ceil((h * TALL + UNDER) / 2) * 2;

  useEffect(() => {
    wish.current.on = on;
    wake.current?.();
  }, [on]);
  useEffect(() => {
    if (kick) wish.current.kicked = performance.now();
    wake.current?.();
  }, [kick]);

  useEffect(() => {
    const canvas = ref.current!;
    const art = Object.assign(document.createElement("canvas"), { width: w, height: high });
    const ctx = art.getContext("2d")!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let p = 0;
    let frame = 0;
    let last = 0;
    let began = 0;
    let look = 0;
    const eye = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      look = Math.max(-1, Math.min(1, (e.clientX - box.left - box.width / 2) / (box.width / 3)));
    };
    const draw = (now: number) => {
      drawOmen(ctx, mood, {
        r,
        h,
        p,
        t: calm ? 1.2 : (now - began) / 1000 + 0.6,
        side,
        look,
        gate: bars && { bars, open },
        kick: Math.min(1, (now - wish.current.kicked) / 620),
      });
      if (bars) canvas.style.opacity = String(Math.min(1, p / 0.12));
      sharp(canvas, art, canvas.clientWidth, canvas.clientHeight);
    };
    const loop = (now: number) => {
      frame = 0;
      const { on } = wish.current;
      if (now - last >= FRAME - 2) {
        const dt = Math.min(60, now - last);
        last = now;
        p = calm ? (on ? 1 : 0) : on ? Math.min(1, p + dt / (bars ? SHOW : IN)) : Math.max(0, p - dt / (bars ? SHOW * 0.6 : OUT));
        draw(now);
      }
      if ((on && !calm) || (p > 0 && !calm)) frame = requestAnimationFrame(loop);
      else if (!on) canvas.getContext("2d")!.clearRect(0, 0, canvas.width, canvas.height);
    };
    wake.current = () => {
      if (frame || (!wish.current.on && p === 0)) return;
      if (p === 0) began = performance.now();
      last = performance.now() - FRAME;
      frame = requestAnimationFrame(loop);
    };
    wake.current();
    window.addEventListener("pointermove", eye, { passive: true });
    return () => {
      wake.current = null;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", eye);
    };
  }, [mood, r, h, w, high, side, bars, open]);

  const css = UNIT * scale;
  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute left-1/2 max-w-none -translate-x-1/2"
      style={{ width: w * css, height: high * css, bottom: -UNDER * css }}
    />
  );
}

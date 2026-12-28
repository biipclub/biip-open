import { useEffect, useRef } from "react";
import { still } from "./motion";

interface Props {
  edge?: "top" | "bottom";
  tall?: boolean;
  className?: string;
}

const GAP = 16;
const REACH = 90;
const RADIUS = 0.95;
const FRAME = 50;
const BAND = "h-[200px] max-sm:h-[150px]";
const TALL = "h-[200px] max-lg:h-[46svh]";

const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function sprite(color: string, dpr: number) {
  const size = Math.ceil(RADIUS * 2 * dpr) + 2;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.beginPath();
  g.arc(size / 2, size / 2, RADIUS * dpr, 0, Math.PI * 2);
  g.fill();
  return c;
}

export function Dots({ edge = "bottom", tall = false, className = "" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const pointer = { x: -9999, y: -9999 };
    const hover = matchMedia("(hover: hover)").matches;
    const dpr = Math.min(2, devicePixelRatio || 1);
    let dot = sprite(css("--dot"), dpr);
    let w = 0;
    let h = 0;
    let dots: { x: number; y: number; fade: number; phase: number; push: number }[] = [];
    let raf = 0;
    let last = 0;
    let visible = true;

    const layout = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      for (let y = GAP / 2; y < h; y += GAP)
        for (let x = GAP / 2; x < w; x += GAP) {
          const t = edge === "bottom" ? y / h : 1 - y / h;
          const fade = 0.75 * Math.max(0, Math.min(1, t * 1.1 - 0.1)) ** 1.8;
          if (fade > 0.02) dots.push({ x, y, fade, phase: Math.random() * Math.PI * 2, push: 0 });
        }
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h);
      const time = now / 1000;
      const calm = still();
      const side = dot.width / dpr;
      for (const d of dots) {
        if (hover) {
          const dist = Math.hypot(d.x - pointer.x, d.y - pointer.y);
          d.push += ((dist < REACH ? 1 - dist / REACH : 0) - d.push) * 0.18;
        }
        const breath = calm ? 1 : 0.55 + 0.45 * Math.sin(time * 0.7 + d.phase);
        const scale = 1 - d.push * 0.9;
        const a = d.fade * breath * (1 - d.push * 0.85);
        if (a < 0.03 || scale < 0.15) continue;
        const s = side * scale;
        ctx.globalAlpha = a;
        ctx.drawImage(dot, d.x - s / 2, d.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < FRAME) return;
      last = now;
      draw(now);
    };

    layout();
    if (still()) draw(0);
    else raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      layout();
      draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    const theme = new MutationObserver(() => (dot = sprite(css("--dot"), dpr)));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const move = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      pointer.x = e.clientX - b.left;
      pointer.y = e.clientY - b.top;
    };
    const leave = () => {
      pointer.x = pointer.y = -9999;
    };
    if (hover) {
      window.addEventListener("pointermove", move, { passive: true });
      document.addEventListener("pointerleave", leave);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      theme.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", leave);
    };
  }, [edge]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 w-full ${tall ? TALL : BAND} ${edge === "bottom" ? "bottom-0" : "top-0"} ${className}`}
    />
  );
}

import type { WeatherId } from "@connect/shared";
import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { DROP, extras, SPARE, sway, TAIL, THEMES, wave, weave, type Cloth, type Gust, type Shape, type Theme } from "./cloth";
import { pixelFor } from "./pixels";

const FRAME_MS = 1000 / 30;
const ROLL_MS = 260;
const UNROLL_MS = 900;

const spring = (k: number) => 1 - Math.exp(-6 * k) * Math.cos(9 * k);

export function Banner({ weather, children }: { weather: WeatherId; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const wanted = useRef(weather);
  const change = useRef<(() => void) | null>(null);
  const theme = THEMES[weather];

  useLayoutEffect(() => {
    wanted.current = weather;
    change.current?.();
  }, [weather]);

  useLayoutEffect(() => {
    const el = box.current!;
    const words = text.current!;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const gust: Gust = { at: 0, force: 0 };
    let look: Theme = THEMES[wanted.current];
    let next: Theme | null = null;
    let shape: Shape;
    let cloth: Cloth;
    let moved: ImageData;
    let px = 4;
    let began = performance.now();
    let letters: { el: HTMLElement; x: number; y: number }[] = [];
    let measured = 0;

    const measure = () => {
      measured = performance.now();
      letters = [...words.querySelectorAll<HTMLElement>("[data-letter]")].map((l) => {
        const line = l.offsetParent as HTMLElement;
        return {
          el: l,
          x: (line.offsetLeft + l.offsetLeft + l.offsetWidth / 2) / px + shape.tail + SPARE,
          y: (line.offsetTop + l.offsetTop + l.offsetHeight / 2) / px,
        };
      });
    };

    const paint = (now: number) => {
      const t = still ? 0 : now / 1000;
      const { width, height } = cloth.image;
      wave(cloth, moved, shape.tail, t, look.wind, gust);
      ctx.putImageData(moved, 0, 0);

      const k = still ? 1 : next ? 1 - Math.min(1, (now - began) / ROLL_MS) ** 2 : spring(Math.min(1, (now - began) / UNROLL_MS));
      const settled = !next && now - began > UNROLL_MS;
      const cut = settled ? height : Math.max(9, Math.min(height, Math.round(k * height)));
      if (cut < height) {
        ctx.clearRect(0, cut, width, height - cut);
        const from = shape.tail + SPARE - 3;
        const roll = cut < shape.h - 4 ? [look.ink, look.cloth.light, look.cloth.face, look.cloth.body, look.ink] : [];
        roll.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.fillRect(from, cut - 5 + i, shape.w + 6, 1);
        });
      }
      ctx.save();
      if (!settled) {
        ctx.beginPath();
        ctx.rect(0, 0, width, Math.max(cut, 9));
        ctx.clip();
      }
      extras(ctx, look, shape, cloth, t);
      ctx.restore();
      words.style.clipPath = settled ? "" : `inset(-40px -200px ${Math.max(0, el.offsetHeight - (cut - 4) * px)}px -200px)`;

      if (still) return;
      const inner = (width - 1) / 2 - SPARE - shape.tail;
      for (const l of letters) {
        const [dx, dy] = sway(l.x, l.y, width, height, inner, shape.tail, t, look.wind, gust);
        l.el.style.translate = `${(-dx * px).toFixed(1)}px ${(-dy * px).toFixed(1)}px`;
      }
    };

    const fit = () => {
      px = Math.min(4, pixelFor(window.innerWidth, window.innerHeight));
      el.style.setProperty("--px", `${px}px`);
      const w = Math.ceil(el.offsetWidth / px);
      const h = Math.ceil(el.offsetHeight / px);
      const tail = Math.max(4, Math.min(TAIL, Math.floor((window.innerWidth - el.offsetWidth) / 2 / px) - 1));
      shape = { w, h, tail, laurel: window.innerWidth >= 640 ? "tall" : px > 2 ? "short" : null };
      cloth = weave(look, shape);
      const size = { width: w + (tail + SPARE) * 2, height: h + DROP + SPARE };
      moved = ctx.createImageData(size.width, size.height);
      Object.assign(canvas, size);
      canvas.style.width = `${size.width * px}px`;
      canvas.style.height = `${size.height * px}px`;
      measure();
      paint(performance.now());
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    window.addEventListener("resize", fit);

    change.current = () => {
      const to = THEMES[wanted.current];
      if (to === look && !next) return;
      if (still) {
        look = to;
        fit();
        return;
      }
      if (!next) began = performance.now();
      next = to;
    };

    const poke = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      gust.at = (e.clientX - r.left) / px;
      gust.force = Math.min(1, gust.force + Math.hypot(e.movementX, e.movementY) / 90);
    };
    window.addEventListener("pointermove", poke, { passive: true });

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS - 2) return;
      last = now;
      gust.force *= 0.94;
      if (next && now - began > ROLL_MS) {
        look = next;
        next = null;
        began = now;
        cloth = weave(look, shape);
      }
      if (now - measured > 1000) measure();
      paint(now);
    };
    if (!still) frame = requestAnimationFrame(loop);

    return () => {
      change.current = null;
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", poke);
    };
  }, [still]);

  return (
    <div
      ref={box}
      className="relative px-[calc(var(--px)*7)] pt-[calc(var(--px)*16)] pb-[calc(var(--px)*9)] sm:px-[calc(var(--px)*21)]"
      style={{ color: theme.text, "--drop": theme.drop, "--accent-text": theme.accent } as CSSProperties}
    >
      <canvas
        ref={ref}
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 max-w-none -translate-x-1/2"
        style={{ imageRendering: "pixelated" }}
      />
      <div
        ref={text}
        className="z-[1] grid justify-items-center gap-2 transition-colors [transition-delay:200ms] duration-200 [@media(max-height:480px)]:gap-1.5"
      >
        {children}
      </div>
    </div>
  );
}

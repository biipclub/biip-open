import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { frac, rnd } from "./pixels";
import { sharp } from "./sharp";
import { BLEED, FLOOR, PLACES, type Fall, type Place } from "./stage";
import type { Weather } from "./weather";

const ready = new Set<string>();
const pictures = new Map<string, HTMLImageElement>();

async function load(place: Place) {
  await Promise.all(
    place.layers.map(({ src }) => {
      const known = pictures.get(src);
      if (known) return known.decode().catch(() => {});
      const img = new Image();
      img.src = src;
      pictures.set(src, img);
      return img.decode().catch(() => {});
    }),
  );
  ready.add(place.id);
}

export function Colosseum({ weather, calm = false, inside = false }: { weather: Weather; calm?: boolean; inside?: boolean }) {
  const { fall, ...at } = PLACES[weather.id];
  const place = inside ? at.inside : at.place;
  const still = useReducedMotion() ?? false;
  const quiet = calm || still;
  const [shown, setShown] = useState<Place | null>(() => (ready.has(place.id) ? place : null));

  useEffect(() => {
    let on = true;
    void load(place).then(() => on && setShown(place));
    return () => {
      on = false;
    };
  }, [place]);

  return (
    <div aria-hidden className="absolute inset-0 overflow-hidden" style={{ background: place.back }}>
      <AnimatePresence initial={false}>
        {shown && (
          <motion.div
            key={shown.id}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2, delay: 0.5 } }}
            transition={{ duration: 0.5 }}
          >
            <Layers place={shown} quiet={quiet} />
          </motion.div>
        )}
      </AnimatePresence>
      {!quiet && fall && <Falling key={fall} fall={fall} />}
    </div>
  );
}

function Layers({ place, quiet }: { place: Place; quiet: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const moves = !quiet;

  useEffect(() => {
    if (!moves || !matchMedia("(hover: hover)").matches) return;
    const el = box.current!;
    const planes = [...el.children] as HTMLElement[];
    const page = el.closest("main");
    let frame = 0;
    let x = 0;
    let y = 0;
    let toX = 0;
    let toY = 0;
    const shift = (at: { x: number; y: number }) => {
      const unit = (innerHeight / 360) * 0.8;
      const snap = (n: number) => Math.round(n * devicePixelRatio) / devicePixelRatio;
      return `translate3d(${snap(-x * at.x * unit)}px, ${snap(-y * at.y * unit)}px, 0)`;
    };
    const step = () => {
      x += (toX - x) * 0.09;
      y += (toY - y) * 0.09;
      planes.forEach((p, i) => (p.style.transform = shift(place.layers[i]!)));
      page
        ?.querySelectorAll<HTMLElement>("[data-ground]")
        .forEach((g) => (g.style.transform = shift(place.layers.length > 1 ? FLOOR : place.layers[0]!)));
      frame = Math.abs(toX - x) + Math.abs(toY - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const move = (e: PointerEvent) => {
      toX = (e.clientX / innerWidth) * 2 - 1;
      toY = (e.clientY / innerHeight) * 2 - 1;
      frame ||= requestAnimationFrame(step);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
      page?.querySelectorAll<HTMLElement>("[data-ground]").forEach((g) => (g.style.transform = ""));
    };
  }, [moves, place]);

  return (
    <div ref={box} className="absolute" style={{ inset: `${-BLEED * 100}%` }}>
      {place.layers.map((l) => (
        <div key={l.src} className={`absolute inset-0 ${moves ? "will-change-transform" : ""}`}>
          <Plane src={l.src} className={l.float && !quiet ? "scene-float" : ""} />
        </div>
      ))}
    </div>
  );
}

function Plane({ src, className }: { src: string; className: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const img = pictures.get(src)!;
    let timer = 0;
    const fit = () => sharp(canvas, img, canvas.clientWidth, canvas.clientHeight, true);
    fit();
    let first = true;
    const watch = new ResizeObserver(() => {
      if (first) return void (first = false);
      clearTimeout(timer);
      timer = window.setTimeout(fit, 120);
    });
    watch.observe(canvas);
    return () => {
      clearTimeout(timer);
      watch.disconnect();
    };
  }, [src]);
  return <canvas ref={ref} className={`size-full ${className}`} />;
}

const TALL = 220;
const FRAME_MS = 1000 / 24;

function draw(c: CanvasRenderingContext2D, fall: Fall, w: number, h: number, t: number) {
  c.clearRect(0, 0, w, h);
  const dot = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), a, b);
  };
  if (fall === "petals")
    for (let i = 0; i < 22; i++) {
      const x = frac(rnd(i) + t * (0.02 + rnd(i + 1) * 0.025)) * w;
      const y = frac(rnd(i + 21) + 0.05 * t) * h + Math.sin(i + t * 2) * 4;
      dot(x, y, 2, 1, i % 2 ? "#ed703b" : "#fff5bb");
    }
  if (fall === "embers")
    for (let i = 0; i < 60; i++) {
      const up = frac(rnd(i) + t * (0.05 + 0.09 * rnd(i + 42)));
      dot(w * rnd(i + 3) + Math.sin(i + t * 1.6) * 6, h * (1 - up), 1, 1 + (i % 2), i % 3 ? "#ff6139" : "#ffde69");
    }
  if (fall === "dust")
    for (let i = 0; i < 24; i++) {
      const up = frac(rnd(i) + t * (0.015 + 0.02 * rnd(i + 9)));
      c.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 1.3 + i));
      dot(w * rnd(i + 5) + Math.sin(i + t * 0.7) * 5, h * (1 - up), 1, 1, "#ffe6a3");
      c.globalAlpha = 1;
    }
  if (fall === "rain" || fall === "storm") {
    const heavy = fall === "storm";
    for (let i = 0; i < w * (heavy ? 0.5 : 0.28); i++) {
      const f = frac(rnd(i) + t * (0.8 + rnd(i + 45) * 0.8));
      const x = frac(rnd(i + 9) - f * 0.08) * w;
      dot(x, f * h, 1, 3 + (i % 4), "#aceeff70");
    }
    const beat = t % 7;
    if (heavy && beat > 3 && beat < 3.22) {
      let x = (0.25 + 0.5 * rnd(Math.floor(t / 7))) * w;
      for (let y = 0; y < h * 0.5; y += 4) {
        dot(x, y, 1, 5, "#dcfdff");
        x += (rnd(y + Math.floor(t / 7)) - 0.5) * 9;
      }
      dot(0, 0, w, h, "#acfcff22");
    }
  }
}

function Falling({ fall }: { fall: Fall }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const c = canvas.getContext("2d")!;
    const fit = () => {
      canvas.height = TALL;
      canvas.width = Math.max(1, Math.round((TALL * canvas.clientWidth) / Math.max(1, canvas.clientHeight)));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(canvas);
    let last = 0;
    let frame = requestAnimationFrame(function loop(now) {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      draw(c, fall, canvas.width, canvas.height, now / 1000);
    });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [fall]);
  return <canvas ref={ref} className="absolute inset-0 size-full" style={{ imageRendering: "pixelated" }} />;
}

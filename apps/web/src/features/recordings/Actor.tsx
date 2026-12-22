import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { alpha, rgb, rnd } from "../start/pixels";
import { useWeather } from "../start/useWeather";
import { LAMP } from "./fx";

export type ActorName = "watanashi" | "luis" | "jonny" | "richard";

const W = 80;
const H = 136;
const PAD = 6;

interface Body {
  neck: number;
  hand?: [number, number, number, number];
  hair?: number;
}

const BODY: Record<ActorName, Body> = {
  watanashi: { neck: 47, hair: 26 },
  luis: { neck: 43 },
  jonny: { neck: 45, hand: [50, 38, 24, 28] },
  richard: { neck: 46, hand: [6, 46, 25, 25] },
};

const pointer = { x: 0, y: 0 };
if (typeof window !== "undefined")
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    },
    { passive: true },
  );

function relight(img: HTMLImageElement, foot: number, light: string, dusk: string, power: number) {
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const c = canvas.getContext("2d")!;
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = "source-atop";
  const shade = c.createLinearGradient(0, 0, 0, foot);
  shade.addColorStop(0, alpha(dusk, 0.32));
  shade.addColorStop(0.5, alpha(dusk, 0.1));
  shade.addColorStop(1, alpha(dusk, 0));
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H);
  const image = c.getImageData(0, 0, W, H);
  const tone = rgb(light);
  const solid = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && image.data[(y * W + x) * 4 + 3]! > 0;
  const next = new ImageData(new Uint8ClampedArray(image.data), W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const at = (y * W + x) * 4;
      if (!image.data[at + 3]) continue;
      const up = Math.max(0, 1 - (foot - y) / (foot * 0.62));
      const under = !solid(x, y + 1) || !solid(x, y + 2) ? 0.34 : 0;
      const flank = !solid(x - 1, y) || !solid(x + 1, y) ? 0.42 : 0;
      const dither = (x + y) % 2 ? 0.012 : -0.012;
      const a = Math.max(0, Math.min(0.92, power * (Math.round((up ** 1.6 * 0.72 + dither) * 12) / 12 + (under + flank) * (0.25 + up))));
      for (let k = 0; k < 3; k++) {
        const base = image.data[at + k]!;
        const lit = 255 - ((255 - base) * (255 - tone[k]!)) / 255;
        next.data[at + k] = base + (lit * 0.7 + tone[k]! * 0.3 - base) * a;
      }
    }
  c.putImageData(next, 0, 0);
  return canvas;
}

export function Actor({
  name,
  scale,
  sink = 0,
  lively = false,
  className = "",
}: {
  name: ActorName;
  scale: number;
  sink?: number;
  lively?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const { weather } = useWeather();
  const awake = useRef(lively);
  awake.current = lively;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const img = new Image();
    const { neck, hand, hair } = BODY[name];
    const lamp = LAMP[weather.id];
    const foot = H * (1 - sink);
    let dim: HTMLCanvasElement;
    let bright: HTMLCanvasElement;
    let look = 0;
    let nod = 0;
    let energy = 0;
    let seen = false;
    let frame = 0;
    let last = 0;
    const seed = name.length * 7;

    const stage = (now: number) => {
      const t = now / 1000 + seed;
      const box = canvas.getBoundingClientRect();
      const wantX = Math.max(-1, Math.min(1, (pointer.x - box.left - box.width / 2) / 420));
      const wantY = Math.max(-1, Math.min(1, (pointer.y - box.top - box.height * 0.3) / 320));
      look += (wantX - look) * 0.16;
      nod += (wantY - nod) * 0.16;
      energy += ((awake.current ? 1 : 0) - energy) * 0.14;
      const breath = Math.sin(t * (1.9 + energy * 3)) * (0.7 + energy * 0.5);
      const talk = energy > 0.3 ? Math.sin(t * 9) * energy : 0;
      const flick = Math.min(
        1,
        Math.max(0, 0.5 + Math.sin(t * lamp.speed) * 0.25 + (rnd(Math.floor(t * lamp.speed * 1.7)) - 0.5) * lamp.shake + energy * 0.35),
      );
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      const paint = (art: HTMLCanvasElement) => {
        for (let y = 0; y < H; y += 2) {
          const up = Math.max(0, 1 - y / foot);
          const lean = look * up ** 1.3 * (4 + energy * 3);
          const isHead = y < neck;
          const head = isHead ? look * 1.6 : 0;
          const curl = hair && y < hair ? Math.sin(t * 2.3 - y * 0.16) * (1 - y / hair) * (1.1 + energy) : 0;
          const lift = y < foot ? breath * Math.min(1, (foot - y) / 60) : 0;
          const bob = isHead ? nod * 1.4 + talk * 0.9 : 0;
          ctx.drawImage(art, 0, y, W, 2, PAD + Math.round(lean + head + curl), PAD + y + Math.round(lift + bob), W, 3);
        }
        if (hand) {
          const [x, y, w, h] = hand;
          const up = 1 - (y + h / 2) / foot;
          const lean = Math.round(look * Math.max(0, up) ** 1.3 * (4 + energy * 3));
          const wave = Math.round(Math.sin(t * (2 + energy * 6)) * (0.6 + energy * 2.2));
          const reach = Math.round(Math.cos(t * (2 + energy * 6)) * energy * 1.4);
          ctx.drawImage(art, x, y, w, h, PAD + x + lean + reach, PAD + y + Math.round(breath) + wave, w, h);
        }
      };
      ctx.globalAlpha = 1;
      paint(dim);
      ctx.globalAlpha = flick;
      paint(bright);
      ctx.globalAlpha = 1;
    };
    const loop = (now: number) => {
      frame = 0;
      if (now - last > 48) {
        last = now;
        stage(now);
      }
      if (seen && !still) frame = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      if (seen && !frame) frame = requestAnimationFrame(loop);
    });
    img.src = `/biip/elenco/${name}.png`;
    void img
      .decode()
      .then(() => {
        dim = relight(img, foot, lamp.color, lamp.dusk, lamp.power * 0.5);
        bright = relight(img, foot, lamp.color, lamp.dusk, lamp.power * 0.95);
        stage(0);
        io.observe(canvas);
      })
      .catch(() => {});
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [name, weather.id, still, sink]);

  return (
    <canvas
      ref={ref}
      width={W + PAD * 2}
      height={H + PAD * 2}
      aria-hidden
      className={`block max-w-none ${className}`}
      style={{ width: (W + PAD * 2) * scale, height: (H + PAD * 2) * scale, margin: -PAD * scale, imageRendering: "pixelated" }}
    />
  );
}

import { BARE, type Recording } from "@connect/shared";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Character } from "../../components/Character";
import { PLACES } from "../start/stage";
import { useWeather } from "../start/useWeather";
import { Actor, type ActorName } from "./Actor";
import { FRAMES, FX, LAMP, shine, sunFor, type Layer, type Sun } from "./fx";

const CAST: Record<string, { actor: ActorName; name: string }> = {
  e_c36592cd0ecf43: { actor: "richard", name: "Richard Designer" },
  e_d0b28c9a6f4f00: { actor: "jonny", name: "Jonny Viccari" },
  e_c79562a8761dda: { actor: "luis", name: "Luis Hoshina" },
  e_watanashi_ui: { actor: "watanashi", name: "Watanashi" },
};

export const guestOf = (r: Pick<Recording, "eventId">) => (r.eventId ? CAST[r.eventId] : undefined);

const hashOf = (id: string) => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 0);

const SIZE = ["", "h-[72%]", "h-[62%] -mx-[4%]", "h-[54%] -mx-[4%]"];

const castOf = (r: Recording) =>
  [...new Map([...r.chapters.flatMap((c) => c.presenter ?? []), ...r.people].map((p) => [p.id, p])).values()].slice(0, 3);

const PX = 3;

function Fx({ layer, on, always, at }: { layer: Layer; on: boolean; always: boolean; at: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();
  const { weather } = useWeather();
  const wish = useRef(on);
  const wake = useRef<(() => void) | null>(null);
  useEffect(() => {
    wish.current = on;
    wake.current?.();
  }, [on]);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let p = 0.25;
    let frame = 0;
    let last = 0;
    let seen = true;
    let sun: Sun | null = null;
    const draw = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (sun) shine(ctx, sun, weather.id, still ? 2 : now / 1000, p);
      FX[weather.id](
        (x, y, w, h, c) => {
          ctx.fillStyle = c;
          ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
        },
        canvas.width,
        canvas.height,
        still ? 2 : now / 1000,
        p,
        layer,
      );
    };
    const fit = () => {
      canvas.width = Math.max(1, Math.ceil(canvas.clientWidth / PX));
      canvas.height = Math.max(1, Math.ceil(canvas.clientHeight / PX));
      sun = layer === "back" ? sunFor(canvas.width, canvas.height, at) : null;
      draw(performance.now());
    };
    const loop = (now: number) => {
      frame = 0;
      if (now - last > 40) {
        const dt = Math.min(80, now - last) / 420;
        last = now;
        p = wish.current ? Math.min(1, p + dt) : Math.max(0.25, p - dt);
        draw(now);
      }
      if (seen && !still && (always || wish.current || p > 0.25)) frame = requestAnimationFrame(loop);
    };
    wake.current = () => {
      if (!frame && !still && seen) frame = requestAnimationFrame(loop);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      seen = !!e?.isIntersecting;
      wake.current?.();
    });
    io.observe(canvas);
    return () => {
      wake.current = null;
      cancelAnimationFrame(frame);
      watch.disconnect();
      io.disconnect();
    };
  }, [weather.id, layer, always, still, at]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" style={{ imageRendering: "pixelated" }} />;
}

function Backdrop({ spot, on, slide }: { spot: [number, number, number]; on: boolean; slide: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { weather } = useWeather();
  const { inside } = PLACES[weather.id];
  const { ratio } = FRAMES[weather.id];
  const [box, setBox] = useState<CSSProperties>({});
  const [x, y, zoom] = spot;
  useLayoutEffect(() => {
    const el = ref.current!;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const need = Math.max(slide / x, (1 - slide) / (1 - x), 1) * w * 1.01;
      const tall = Math.max(h * zoom * 0.82, need / ratio);
      const wide = tall * ratio;
      const clamp = (n: number, min: number) => Math.max(min, Math.min(0, n));
      setBox({ width: wide, height: tall, left: clamp(w * slide - x * wide, w - wide), top: clamp(h * 0.5 - y * tall, h - tall) });
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ratio, x, y, zoom, slide]);
  return (
    <span ref={ref} className="absolute inset-0 overflow-hidden" style={{ background: inside.back }}>
      <span className={`absolute inset-0 transition-transform duration-700 ease-out-quint ${on ? "scale-[1.07]" : ""}`}>
        <img src={inside.layers[0]!.src} alt="" draggable={false} className="absolute max-w-none" style={box} />
      </span>
    </span>
  );
}

export function Cover({
  recording,
  on = false,
  always = false,
  scale = 2,
  sink = 0.42,
  at = 0.5,
  floor = "var(--sk1)",
}: {
  recording: Recording;
  on?: boolean;
  always?: boolean;
  scale?: number;
  sink?: number;
  at?: number;
  floor?: string;
}) {
  const { weather } = useWeather();
  const still = useReducedMotion();
  const guest = guestOf(recording);
  const cast = castOf(recording);
  const { spots } = FRAMES[weather.id];
  const spot = always ? spots[0]! : spots[hashOf(recording.id) % spots.length]!;
  const lamp = LAMP[weather.id].color;
  return (
    <span aria-hidden className="absolute inset-0">
      <Backdrop spot={spot} on={on} slide={at} />
      <span className="absolute inset-0 overflow-hidden">
        <span
          className="absolute inset-0"
          style={{
            background: `radial-gradient(70% 85% at ${at * 100}% 46%, transparent 30%, color-mix(in srgb, ${floor} 72%, transparent) 100%)`,
          }}
        />
        <Fx layer="back" on={on} always={always} at={at} />
        <span
          className={`absolute bottom-[-30%] h-[95%] w-[90%] -translate-x-1/2 transition-opacity duration-500 ${on ? "opacity-100" : "opacity-65"}`}
          style={{
            left: `${at * 100}%`,
            background: `radial-gradient(closest-side, ${lamp}cc, ${lamp}55 45%, transparent)`,
            mixBlendMode: "screen",
          }}
        />
        <span
          className="absolute inset-x-0 bottom-0 h-[38%]"
          style={{ background: `linear-gradient(transparent, color-mix(in srgb, ${floor} 60%, transparent) 55%, ${floor})` }}
        />
      </span>
      <span className="absolute inset-x-0 -top-20 bottom-0" style={{ clipPath: "inset(0)" }}>
        <motion.span
          className="absolute bottom-0 flex h-[calc(100%-80px)] items-end justify-center"
          style={{ left: `${at * 100}%`, x: "-50%", transformOrigin: "50% 100%" }}
          initial={still ? false : { y: 70, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 190, damping: 17, delay: 0.12 }}
        >
          <motion.span
            className="flex h-full items-end justify-center"
            style={{ transformOrigin: "50% 100%" }}
            animate={still ? undefined : { y: on ? -8 : 0, scale: on ? 1.06 : 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 14 }}
          >
            {guest ? (
              <span style={{ marginBottom: -136 * scale * sink }}>
                <Actor name={guest.actor} scale={scale} sink={sink} lively={on} />
              </span>
            ) : (
              cast.map((p) => (
                <Character
                  key={p.id}
                  outfit={p.outfit ?? BARE}
                  clay={p.clay}
                  block={1}
                  className={`breathe -mb-[4%] w-auto [image-rendering:pixelated] ${SIZE[cast.length]}`}
                />
              ))
            )}
          </motion.span>
        </motion.span>
      </span>
      <span className="absolute inset-0 overflow-hidden">
        <span
          className="absolute inset-x-0 bottom-0 h-[26%]"
          style={{
            background: `linear-gradient(transparent, color-mix(in srgb, ${floor} 38%, transparent) 50%, color-mix(in srgb, ${floor} 92%, transparent) 92%, ${floor})`,
          }}
        />
        <span
          className={`absolute bottom-[-16%] h-[44%] w-[72%] -translate-x-1/2 transition-opacity duration-500 ${on ? "opacity-90" : "opacity-60"}`}
          style={{
            left: `${at * 100}%`,
            background: `radial-gradient(closest-side, ${lamp}99, ${lamp}33 55%, transparent)`,
            mixBlendMode: "screen",
          }}
        />
      </span>
      <span
        className="absolute inset-0 overflow-hidden"
        style={{ maskImage: "linear-gradient(#000 72%, transparent 97%)", WebkitMaskImage: "linear-gradient(#000 72%, transparent 97%)" }}
      >
        <Fx layer="front" on={on} always={always} at={at} />
      </span>
    </span>
  );
}

import type { ConnectEvent, PublicUser, WeatherId } from "@connect/shared";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Art } from "../../components/Art";
import { AvatarStack } from "../../components/Avatar";
import { PixelButton } from "../../components/PixelButton";
import { googleCalendarUrl } from "../../lib/calendar";
import { plural } from "../../lib/format";
import { burst } from "../start/burst";
import { sharp } from "../start/sharp";
import type { Portal, Spot } from "../start/stage";
import { Omen } from "./Omen";
import { leftUntil } from "./when";

const LIFT_MS = 1050;

function vault({ x, top, r, foot, curtain }: Portal) {
  const m = new Path2D();
  if (curtain === "tarde") {
    m.moveTo(887, 442);
    m.bezierCurveTo(875, 512, 864, 547, 821, 575);
    m.lineTo(829, 672);
    m.lineTo(945, 672);
    m.lineTo(952, 575);
    m.bezierCurveTo(909, 545, 899, 508, 887, 442);
  } else if (curtain === "noite") {
    m.moveTo(887, 429);
    m.bezierCurveTo(870, 497, 846, 531, 805, 554);
    m.lineTo(818, 655);
    m.lineTo(955, 655);
    m.lineTo(966, 554);
    m.bezierCurveTo(927, 535, 899, 475, 887, 429);
  } else {
    m.moveTo(x - r, foot);
    m.lineTo(x - r, top + r);
    m.arc(x, top + r, r, Math.PI, 2 * Math.PI);
    m.lineTo(x + r, foot);
  }
  m.closePath();
  return m;
}

const HALL = ["#48172c", "#6e1933", "#8b1e35", "#b53730", "#d2542b", "#f08532", "#ffb64b", "#ffe58b"];

function drawGate(ctx: CanvasRenderingContext2D, p: Portal, lift: number, part: "back" | "bars") {
  const { x, top, r, foot, bars } = p;
  const rect = (a: number, b: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(a), Math.round(b), w, h);
  };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.translate(-(x - r), -top);
  ctx.clip(vault(p));
  if (part === "back" && p.hall) {
    HALL.forEach((c, n) => {
      ctx.beginPath();
      ctx.fillStyle = c;
      ctx.arc(x, top + 64 + 17 * n, r - n * 6, Math.PI, 2 * Math.PI);
      ctx.lineTo(x + r - n * 6, foot);
      ctx.lineTo(x - r + n * 6, foot);
      ctx.fill();
    });
    for (let z = 0; z < 5; z++) rect(x - 34 - z * 8, foot - 25 + z * 5, 68 + z * 16, 3, "#fdb446");
  }
  const dark = ctx.createLinearGradient(0, top, 0, foot);
  const deep = Math.round((1 - lift) * 150 + 40)
    .toString(16)
    .padStart(2, "0");
  dark.addColorStop(0, `#180e21${deep}`);
  dark.addColorStop(
    1,
    `#100918${Math.round((1 - lift) * 70)
      .toString(16)
      .padStart(2, "0")}`,
  );
  ctx.fillStyle = dark;
  if (part === "back") {
    ctx.fillRect(x - r, top, 2 * r, foot - top);
    ctx.restore();
    return;
  }
  const [ink, face, light] = bars;
  ctx.translate(0, -Math.round(lift * (foot - top + 10)));
  const rows = [32, 99, 166, 231];
  for (const off of rows) {
    rect(x - r - 4, foot - off, 2 * r + 10, 10, ink);
    rect(x - r - 4, foot - off, 2 * r + 10, 5, face);
    rect(x - r - 4, foot - off, 2 * r + 10, 2, light);
  }
  const step = p.hall ? 20 : 22;
  for (let j = -5; j <= 5; j++) {
    const at = x + j * step;
    rect(at - 5, top - 5, 10, foot - top - 5, ink);
    rect(at - 3, top - 5, 5, foot - top - 5, face);
    rect(at - 3, top - 5, 2, foot - top - 5, light);
    for (const off of rows) {
      rect(at - 5, foot - off - 1, 10, 10, ink);
      rect(at - 4, foot - off, 8, 6, face);
      rect(at - 2, foot - off + 1, 4, 3, "#f1ad58");
    }
    for (let u = 0; u < 5; u++) {
      rect(at - 6 + u, foot - 12 + u * 2, 12 - 2 * u, 2, ink);
      rect(at - 4 + u, foot - 12 + u * 2, 5 - u, 2, face);
    }
  }
  ctx.restore();
}

function Grate({ portal, open, part }: { portal: Portal; open: boolean; part: "back" | "bars" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lift = useRef(open ? 1 : 0);
  useEffect(() => {
    const canvas = ref.current!;
    const art = Object.assign(document.createElement("canvas"), { width: portal.r * 2, height: portal.foot - portal.top });
    const ctx = art.getContext("2d")!;
    const to = open ? 1 : 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) lift.current = to;
    const paint = () => {
      const k = lift.current;
      drawGate(ctx, portal, k * k * (3 - 2 * k), part);
      sharp(canvas, art, canvas.clientWidth, canvas.clientHeight);
    };
    paint();
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      if (lift.current === to) return;
      const d = Math.min(70, now - last) / LIFT_MS;
      last = now;
      lift.current = to ? Math.min(1, lift.current + d) : Math.max(0, lift.current - d);
      paint();
      frame = requestAnimationFrame(step);
    });
    const watch = new ResizeObserver(paint);
    watch.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [portal, open, part]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" />;
}

interface OpenRoom {
  id: string;
  title: string;
  count: number;
  people: PublicUser[];
}

export function Gate({
  mood,
  scale,
  portal,
  spot,
  compact,
  room,
  next,
  now,
  onEnter,
}: {
  mood: WeatherId;
  scale: number;
  portal: Portal;
  spot: Spot;
  compact: boolean;
  room?: OpenRoom;
  next?: ConnectEvent;
  now: number;
  onEnter: () => void;
}) {
  const grate = useRef<HTMLSpanElement>(null);
  const [on, setOn] = useState(false);
  const [kick, setKick] = useState(0);
  const still = useReducedMotion();
  const waits = next && Date.parse(next.startsAt) > now;
  const knock = (x: number, y: number) => {
    setKick((n) => n + 1);
    if (room) return onEnter();
    const el = grate.current!;
    el.classList.remove("rattle");
    void el.offsetWidth;
    el.classList.add("rattle");
    burst(x || innerWidth / 2, y || innerHeight / 2);
  };
  return (
    <div className="absolute" style={spot}>
      <span aria-hidden className="absolute inset-0">
        <Grate portal={portal} open={!!room} part="back" />
      </span>
      <Omen
        mood={mood}
        on={on}
        kick={kick}
        half={portal.r}
        tall={portal.foot - portal.top}
        side={-1}
        scale={scale}
        bars={portal.curtain && portal.bars}
        open={!!room}
      />
      <button
        type="button"
        aria-label={room ? "Entrar na sala" : "Portão trancado"}
        onPointerEnter={() => setOn(true)}
        onPointerLeave={() => setOn(false)}
        onClick={(e) => knock(e.clientX, e.clientY)}
        className="peer absolute inset-0 cursor-pointer overflow-hidden"
      >
        <span
          ref={grate}
          className={`absolute inset-0 transition-opacity ${portal.curtain && on ? "opacity-0 duration-100" : "opacity-100 duration-200"}`}
          style={{ transitionDelay: portal.curtain && !on ? "480ms" : "0ms" }}
        >
          <Grate portal={portal} open={!!room} part="bars" />
        </span>
        {room && room.count > 0 && (
          <span className="absolute inset-x-0 bottom-[18%] grid place-items-center">
            <AvatarStack people={room.people} max={3} size="md" ring="ring-[var(--frame)]" />
          </span>
        )}
      </button>
      <div
        className={`absolute top-[calc(100%+18px)] -translate-x-1/2 justify-items-center gap-5 ${compact && !room && next ? "left-[calc(50%-26px)]" : "left-1/2"}`}
      >
        <motion.div
          key={mood}
          className="grid justify-items-center gap-5"
          initial={still ? false : { y: 60, opacity: 0, scale: 0.9 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 16, delay: 0.12 }}
        >
          {room ? (
            <button
              type="button"
              onClick={onEnter}
              className="skin skin-main skin-press grid w-max min-w-[190px] cursor-pointer gap-1.5 px-6 pt-3 pb-4 text-center"
            >
              <b className="pix flex items-center justify-center gap-2 text-[30px] leading-none">
                <Art name="porta" live />
                Entrar na sala
              </b>
              <span className="text-[13px] leading-tight font-medium">
                {room.count ? `${plural(room.count, "pessoa", "pessoas")} lá dentro` : "Ninguém lá dentro ainda"}
              </span>
            </button>
          ) : (
            <span className="skin skin-plate grid w-max gap-1.5 px-6 pt-2.5 pb-4 text-center">
              <span className="text-[14px] leading-tight font-semibold">
                {waits ? "O próximo evento começa em" : next ? "O evento já vai começar" : "Trancada por enquanto"}
              </span>
              <b className="pix flex items-center justify-center gap-2 text-[34px] leading-none tabular">
                {next && <Art name="ampulheta" live />}
                {waits ? leftUntil(next.startsAt, now) : next ? "Fica por aqui" : "Sem evento marcado"}
              </b>
            </span>
          )}
          {!room && next && (
            <PixelButton
              size="sm"
              tone="gold"
              art="calendario"
              href={googleCalendarUrl(next)}
              className={compact ? "absolute top-1/2 left-[calc(100%+14px)] -translate-y-1/2 px-2" : ""}
            >
              <span className={compact ? "sr-only" : ""}>Colocar na minha agenda</span>
            </PixelButton>
          )}
        </motion.div>
      </div>
    </div>
  );
}

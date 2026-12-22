import { CalendarPlus } from "@phosphor-icons/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import type { ConnectEvent, PublicUser } from "@connect/shared";
import { googleCalendarUrl } from "../../lib/calendar";
import { plural } from "../../lib/format";
import { AvatarStack } from "../../components/Avatar";
import { PixelButton } from "../../components/PixelButton";
import { CREAM, glowAt, INK, PIXEL_FONT, pixelEdge } from "../start/pixel";
import { leftUntil } from "./when";

/** Portão em pixels da arte. */
const W = 44;
const H = 48;
const OUT = 21;
const IN = 16;
const STONE = { light: "#ffbe83", face: "#f29660", shade: "#c96a48" };
const IRON = { light: "#8d8794", face: "#5f5968", shade: "#3d3846" };
const DARK = "#2a0c14";
/** A grade sobe ou desce em degraus, no passo dos pixels. */
const STEPS = 14;
const STEP_MS = 55;

/** `lift` diz quanto a grade subiu: 0 trancado, 1 aberto. */
function drawGate(ctx: CanvasRenderingContext2D, lift: number) {
  const cx = W / 2;
  const inside = (x: number, y: number, r: number) => {
    const dx = x + 0.5 - cx;
    const top = OUT + 1;
    return Math.abs(dx) < r && (y >= top || dx * dx + (top - y - 0.5) ** 2 < r * r);
  };
  const foot = Math.round(H - lift * (H - OUT + IN));
  const bars = (x: number, y: number) => {
    const col = (x - 6) % 5;
    if (y >= foot || col < 0) return null;
    if (y >= foot - 2) return col === 1 || (col < 3 && y < foot - 1) ? IRON.light : null;
    if (col < 3) return [IRON.light, IRON.face, IRON.shade][col]!;
    return (foot - y) % 8 === 0 ? IRON.shade : (foot - y) % 8 === 1 ? IRON.face : null;
  };
  ctx.clearRect(0, 0, W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!inside(x, y, OUT)) continue;
      if (inside(x, y, IN)) ctx.fillStyle = bars(x, y) ?? (lift > 0 ? glowAt(x, y, W, H) : DARK);
      else {
        const edge = !inside(x - 1, y, OUT) || !inside(x, y - 1, OUT);
        const joint = y > OUT ? y % 7 === 0 : Math.floor((Math.atan2(OUT + 1 - y, x + 0.5 - cx) / Math.PI) * 9 * 4) % 4 === 0;
        ctx.fillStyle = joint || !inside(x + 1, y, OUT) ? STONE.shade : edge ? STONE.light : STONE.face;
      }
      ctx.fillRect(x, y, 1, 1);
    }
}

/** O arco de pedra. Quando o evento começa ou acaba com a página aberta, a grade se mexe. */
function Arch({ open, children }: { open: boolean; children?: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lift = useRef<number | null>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const to = open ? STEPS : 0;
    if (lift.current === null || matchMedia("(prefers-reduced-motion: reduce)").matches) lift.current = to;
    drawGate(ctx, lift.current / STEPS);
    if (lift.current === to) return;
    const timer = setInterval(() => {
      lift.current! += Math.sign(to - lift.current!);
      drawGate(ctx, lift.current! / STEPS);
      if (lift.current === to) clearInterval(timer);
    }, STEP_MS);
    return () => clearInterval(timer);
  }, [open]);
  return (
    <span className="relative grid aspect-[44/48] w-[132px] place-items-center sm:w-[176px]">
      <canvas ref={ref} width={W} height={H} aria-hidden className="absolute inset-0 size-full" style={{ imageRendering: "pixelated" }} />
      <span className="relative pt-[25%]">{children}</span>
    </span>
  );
}

const PLAQUE = { background: CREAM, color: INK, boxShadow: pixelEdge(INK, 3) };

export interface OpenRoom {
  id: string;
  title: string;
  count: number;
  people: PublicUser[];
}

/** A porta do meio: aberta e acesa com quem está lá dentro, ou trancada até o próximo evento. */
export function Gate({ room, next, now, onEnter }: { room?: OpenRoom; next?: ConnectEvent; now: number; onEnter: () => void }) {
  const waits = next && Date.parse(next.startsAt) > now;
  return (
    <div className="grid justify-items-center gap-3">
      {room ? (
        <button type="button" onClick={onEnter} className="group grid cursor-pointer justify-items-center gap-3">
          <Arch open>{room.count > 0 && <AvatarStack people={room.people} max={3} size="md" ring="ring-[#3b1a12]" />}</Arch>
          <span
            className="grid min-w-[176px] gap-1 px-4 py-2.5 text-center transition-transform group-hover:-translate-y-0.5"
            style={PLAQUE}
          >
            <b className="text-[17px] leading-tight font-bold">Entrar na sala</b>
            <span className="text-[13px] leading-tight font-medium">
              {room.count ? `${plural(room.count, "pessoa", "pessoas")} lá dentro` : "Ninguém lá dentro ainda"}
            </span>
          </span>
        </button>
      ) : (
        <>
          <Arch open={false} />
          <span className="grid gap-1.5 px-5 py-3 text-center" style={PLAQUE}>
            <span className="text-[14px] leading-tight font-semibold">
              {waits ? "O próximo evento começa em" : next ? "O evento já vai começar" : "Trancada por enquanto"}
            </span>
            <b className="text-[26px] leading-none font-bold tabular" style={{ fontFamily: PIXEL_FONT }}>
              {waits ? leftUntil(next.startsAt, now) : next ? "Fica por aqui" : "Sem evento marcado"}
            </b>
          </span>
          {next && (
            <PixelButton size="sm" tone="gold" icon={CalendarPlus} href={googleCalendarUrl(next)} className="mt-2">
              Colocar na minha agenda
            </PixelButton>
          )}
        </>
      )}
    </div>
  );
}

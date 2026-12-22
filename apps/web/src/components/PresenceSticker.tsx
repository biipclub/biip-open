import { useId } from "react";
import { useReducedMotion } from "motion/react";
import { Microphone } from "@phosphor-icons/react";
import { Glare } from "./SubBadge";

const W = 320;
const H = 196;
const PAD = 14;
const R = 30;
const STUB = 226;
const BITE = 15;
const TEXT_END = STUB - 20;
const CREAM = "#fffdf7";
const INK = "#2b1e06";
const RAYS = 14;
const TYPE = { fontFamily: "var(--font-display)" } as const;

const TICKET = [
  `M ${R} 0 H ${STUB - BITE} A ${BITE} ${BITE} 0 0 0 ${STUB + BITE} 0 H ${W - R} A ${R} ${R} 0 0 1 ${W} ${R}`,
  `V ${H - R} A ${R} ${R} 0 0 1 ${W - R} ${H} H ${STUB + BITE} A ${BITE} ${BITE} 0 0 0 ${STUB - BITE} ${H}`,
  `H ${R} A ${R} ${R} 0 0 1 0 ${H - R} V ${R} A ${R} ${R} 0 0 1 ${R} 0 Z`,
].join(" ");

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `#${[n >> 16, (n >> 8) & 255, n & 255]
    .map((c) =>
      Math.round(c * (1 + k))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};

export interface Framing {
  x: number;
  y: number;
  w: number;
}

function rays(cx: number, cy: number, reach: number) {
  const step = 160 / RAYS;
  return Array.from({ length: RAYS }, (_, i) => {
    const a = ((-170 + i * step) * Math.PI) / 180;
    const b = ((-170 + i * step + step * 0.5) * Math.PI) / 180;
    return `M ${cx} ${cy} L ${cx + Math.cos(a) * reach} ${cy + Math.sin(a) * reach} L ${cx + Math.cos(b) * reach} ${cy + Math.sin(b) * reach} Z`;
  }).join(" ");
}

function Portrait({
  uid,
  photo,
  framing,
  color,
  cx,
  cy,
  r,
  badge,
}: {
  uid: string;
  photo: string;
  framing: Framing;
  color: string;
  cx: number;
  cy: number;
  r: number;
  badge: boolean;
}) {
  const source = cy + r * 1.05;
  return (
    <>
      <defs>
        <clipPath id={`${uid}-face`}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
        <radialGradient id={`${uid}-glow`} cx={cx} cy={source} r={r * 1.5} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={CREAM} stopOpacity="0.95" />
          <stop offset="0.45" stopColor={color} stopOpacity="0.55" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-beam`} cx={cx} cy={source} r={r * 2.1} gradientUnits="userSpaceOnUse">
          <stop offset="0.1" stopColor={CREAM} stopOpacity="0.7" />
          <stop offset="1" stopColor={CREAM} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r + 5} fill={CREAM} />
      <g clipPath={`url(#${uid}-face)`}>
        <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} fill={shade(color, -0.42)} />
        <path d={rays(cx, source, r * 2.2)} fill={`url(#${uid}-beam)`} />
        <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} fill={`url(#${uid}-glow)`} />
        <image
          href={photo}
          x={cx + framing.x * r}
          y={cy + framing.y * r}
          width={framing.w * r}
          height={framing.w * r * 2}
          preserveAspectRatio="xMidYMin meet"
        />
      </g>
      {badge && (
        <>
          <circle cx={cx + r * 0.74} cy={cy + r * 0.74} r={13} fill={INK} stroke={CREAM} strokeWidth={3.5} />
          <Microphone x={cx + r * 0.74 - 8} y={cy + r * 0.74 - 8} size={16} weight="fill" color={CREAM} />
        </>
      )}
    </>
  );
}

export function PresenceSticker({
  guest,
  photo,
  framing = { x: -1, y: -1, w: 2 },
  series = "Quinta Convida",
  date,
  year,
  color = "#f0b43c",
  width = 160,
  delay = 0,
  className = "",
}: {
  guest: string;
  photo: string;
  framing?: Framing;
  series?: string;
  date: string;
  year?: string;
  color?: string;
  width?: number;
  delay?: number;
  className?: string;
}) {
  const uid = `ticket${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const still = useReducedMotion();
  const tiny = width < 96;
  const name = Math.min(32, (TEXT_END - 28) / (guest.length * 0.58));
  const full = W + PAD * 2;
  const tall = H + PAD * 2;

  return (
    <svg viewBox={`0 0 ${full} ${tall}`} width={width} height={(width * tall) / full} role="img" className={`shrink-0 ${className}`}>
      <title>{`Presença · ${series} com ${guest} · ${date}`}</title>
      <defs>
        <Glare id={`${uid}-glare`} width={W} height={H} delay={delay} />
        <clipPath id={`${uid}-body`}>
          <path d={TICKET} />
        </clipPath>
        <pattern id={`${uid}-grid`} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="0.95" fill={INK} fillOpacity="0.13" />
        </pattern>
        <radialGradient id={`${uid}-fade`} cx="0.28" cy="0.3" r="0.7">
          <stop offset="0.2" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${uid}-dots`} maskUnits="userSpaceOnUse" x="0" y="0" width={STUB} height={H}>
          <rect width={STUB} height={H} fill={`url(#${uid}-fade)`} />
        </mask>
      </defs>

      <g transform={`translate(${PAD} ${PAD})`}>
        <path d={TICKET} fill={CREAM} stroke={INK} strokeOpacity={0.2} strokeWidth={PAD * 2 + 2} strokeLinejoin="round" />
        <path d={TICKET} fill={CREAM} stroke={CREAM} strokeWidth={PAD * 2} strokeLinejoin="round" />

        <g clipPath={`url(#${uid}-body)`}>
          <rect width={W} height={H} fill={color} />
          <rect x={STUB} width={W - STUB} height={H} fill={shade(color, -0.14)} />
          <rect width={STUB} height={H} fill={`url(#${uid}-grid)`} mask={`url(#${uid}-dots)`} />
        </g>
        <line
          x1={STUB}
          x2={STUB}
          y1={BITE + 10}
          y2={H - BITE - 10}
          stroke={INK}
          strokeOpacity={0.38}
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeDasharray="0.1 10"
        />

        {tiny ? (
          <Portrait uid={uid} photo={photo} framing={framing} color={color} cx={STUB / 2} cy={H / 2} r={64} badge={false} />
        ) : (
          <>
            <Portrait uid={uid} photo={photo} framing={framing} color={color} cx={62} cy={64} r={38} badge />
            {series
              .toUpperCase()
              .split(" ")
              .slice(0, 2)
              .map((word, i) => (
                <text
                  key={word}
                  x={114}
                  y={58 + i * 21}
                  {...TYPE}
                  fontSize="17"
                  fontWeight={800}
                  letterSpacing="1.4"
                  fill={INK}
                  fillOpacity={0.72}
                >
                  {word}
                </text>
              ))}
            <text x={28} y={144} {...TYPE} fontSize={name} fontWeight={800} letterSpacing="-0.4" fill={INK}>
              {guest}
            </text>
            <text x={28} y={171} {...TYPE} fontSize="11" fontWeight={800} letterSpacing="1.8" fill={INK} fillOpacity={0.55}>
              PRESENÇA CONFIRMADA
            </text>
          </>
        )}

        <g transform={`translate(${STUB + (W - STUB) / 2} ${H / 2}) rotate(-90)`}>
          <text y={tiny ? 22 : 12} textAnchor="middle" {...TYPE} fontSize={tiny ? 62 : 38} fontWeight={800} letterSpacing="-0.5" fill={INK}>
            {date}
          </text>
          {!tiny && year && (
            <text y={36} textAnchor="middle" {...TYPE} fontSize="12" fontWeight={800} letterSpacing="3" fill={INK} fillOpacity={0.55}>
              {year}
            </text>
          )}
        </g>

        {!still && (
          <g clipPath={`url(#${uid}-body)`}>
            <rect width={W} height={H} fill={`url(#${uid}-glare)`} />
          </g>
        )}
      </g>
    </svg>
  );
}

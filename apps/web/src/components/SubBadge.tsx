import { useId, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { MagnifyingGlass, Microphone, TerminalWindow } from "@phosphor-icons/react";
import { subSays } from "@connect/shared";

export interface Tone {
  n: number;
  name: string;
  color: string;
}

const PALETTE: [string, string][] = [
  ["mel", "#f0b43c"],
  ["céu", "#3fb4f0"],
  ["anil", "#6b84f5"],
  ["lilás", "#a77bf3"],
  ["rosa", "#f06cc9"],
  ["coral", "#f4635e"],
  ["laranja", "#f88b2f"],
  ["lima", "#9fcc3b"],
  ["turquesa", "#1fc0a6"],
  ["petróleo", "#2a8ca0"],
  ["vinho", "#b8476c"],
  ["safira", "#3557d6"],
];

export const TONES: Tone[] = PALETTE.map(([name, color], i) => ({ n: i + 1, name, color }));

export const FOUNDER = "#e4b156";

export const toneOf = (months: number) => TONES[(Math.max(1, months) - 1) % TONES.length];

export function Glare({ id, width, height, delay }: { id: string; width: number; height: number; delay: number }) {
  const still = useReducedMotion();
  if (still) return null;
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2={height}>
      <stop offset="0.3" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.44" stopColor="#fff" stopOpacity="0.22" />
      <stop offset="0.5" stopColor="#fff" stopOpacity="0.42" />
      <stop offset="0.56" stopColor="#fff" stopOpacity="0.22" />
      <stop offset="0.7" stopColor="#fff" stopOpacity="0" />
      <animateTransform
        attributeName="gradientTransform"
        type="translate"
        values={`${-width} ${-height}; ${width} ${height}; ${width} ${height}`}
        keyTimes="0; 0.5; 1"
        calcMode="spline"
        keySplines="0.3 0 0.7 1; 0 0 1 1"
        dur="5s"
        begin={`${delay}s`}
        repeatCount="indefinite"
      />
    </linearGradient>
  );
}

function Painted({
  id,
  width,
  height,
  color,
  delay = 0,
  label,
  children,
}: {
  id: string;
  width: number;
  height: number;
  color: string;
  delay?: number;
  label: string;
  children: ReactNode;
}) {
  const still = useReducedMotion();
  return (
    <>
      <defs>
        <Glare id={`${id}-glare`} width={width} height={height} delay={delay} />
        <mask id={`${id}-shape`} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          {children}
        </mask>
      </defs>
      <title>{label}</title>
      <g mask={`url(#${id}-shape)`}>
        <rect width={width} height={height} fill={color} />
        {!still && <rect width={width} height={height} fill={`url(#${id}-glare)`} />}
      </g>
    </>
  );
}
const CASTLE =
  "M670.826 7305.51C283.999 7242.22 21.9677 6909.17 54.8525 6518.58C138.415 5526.07 299.456 3677.4 409.259 2587.74C418.203 2498.98 399.484 2409.82 355.482 2332.22C311.074 2253.9 292.413 2163.6 302.136 2074.1L430.305 894.263C471.263 517.239 789.623 231.59 1168.86 231.59H1426.28C1665.37 231.59 1864.89 414.157 1886.06 652.307L1903.47 848.218C1914.79 975.471 2021.39 1073.02 2149.15 1073.02C2270.66 1073.02 2374.07 984.524 2392.83 864.471L2434.25 599.516C2477.54 322.595 2718.89 120.327 2999.11 126.127L3735.45 141.368C3993.69 146.713 4204.62 349.325 4220.34 607.143L4234.75 843.471C4242.62 972.449 4349.51 1073.02 4478.73 1073.02C4597.86 1073.02 4699.64 987.143 4719.68 869.711L4756.78 652.307C4798.24 409.304 5008.85 231.59 5255.37 231.59H5465.31C5850.21 231.59 6173.42 521.277 6215.41 903.878L6343.06 2067.16C6353.3 2160.43 6329.6 2254.26 6276.32 2331.49C6222.91 2408.9 6199.23 2502.99 6209.65 2596.45L6637.5 6437.2C6684.8 6861.78 6390.15 7248.61 5968.25 7315.81L5108.94 7452.68C4638.69 7527.58 4207.52 7177.64 4184.08 6702.04L4166.68 6349.21C4145.68 5923.21 3794.17 5588.6 3367.65 5588.6H3277.81C2848.69 5588.6 2496 5927.18 2478.48 6355.94L2464.82 6690.27C2445.21 7170.1 2010.24 7524.66 1536.31 7447.12L670.826 7305.51Z";

const EYE = { width: 718.783, height: 1332.26, rx: 200 };
const TAG = { x: 4820, y: 140, width: 2166, height: 2189, rx: 660 };
const GAP = 280;
const TYPE = { fontFamily: "var(--font-display)", fontVariantNumeric: "tabular-nums" } as const;

export function SubBadge({ months, size = 16, className = "" }: { months: number; size?: number; className?: string }) {
  const uid = `seal${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const n = Math.min(12, Math.max(1, months));
  return (
    <svg viewBox="0 0 7126 7593" width={(size * 7126) / 7593} height={size} role="img" className={`shrink-0 ${className}`}>
      <Painted id={uid} width={7126} height={7593} color={toneOf(n).color} delay={(n % 4) * 0.6} label={subSays(n)}>
        <path d={CASTLE} fill="#fff" />
        <rect {...EYE} transform="matrix(0.999989 -0.00474032 0.00535101 0.999986 2035 3191.86)" fill="#000" />
        <rect {...EYE} transform="matrix(0.999989 -0.00474032 0.00535101 0.999986 3843 3191.41)" fill="#000" />
        <rect x={TAG.x - GAP} y={TAG.y - GAP} width={TAG.width + GAP * 2} height={TAG.height + GAP * 2} rx={TAG.rx + GAP} fill="#000" />
        <rect {...TAG} fill="#fff" />
        <text
          x={TAG.x + TAG.width / 2}
          y={TAG.y + TAG.height / 2 + 40}
          textAnchor="middle"
          dominantBaseline="central"
          fontWeight={800}
          fontSize={n > 9 ? 1240 : 1460}
          letterSpacing={n > 9 ? -50 : 0}
          fill="#000"
          style={TYPE}
        >
          {n}
        </text>
      </Painted>
    </svg>
  );
}

const CREAM = "#fffdf7";

const DEV = "#f0c35a";
const TERMINAL = "#15130f";

export function DevTag({ size = 16 }: { size?: number }) {
  const still = useReducedMotion();
  const ring = Math.max(1.5, Math.round(size * 0.1 * 2) / 2);
  return (
    <span
      aria-label="Dev do biip club"
      className="relative isolate inline-flex shrink-0 items-center overflow-hidden rounded-full font-mono leading-none font-bold shadow-[0_0_0_var(--ring)_#fffdf7] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14)]"
      style={{
        height: size,
        gap: size * 0.2,
        paddingLeft: size * 0.24,
        paddingRight: size * 0.36,
        marginInline: ring,
        fontSize: Math.max(8, size * 0.54),
        color: CREAM,
        background: TERMINAL,
        ["--ring" as string]: `${ring}px`,
      }}
    >
      <TerminalWindow weight="fill" size={size * 0.68} color={DEV} />
      <span>
        <span style={{ color: DEV }}>dev</span> biip
      </span>
      {!still && (
        <motion.i
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[40%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.18),transparent)]"
          initial={{ x: "-120%" }}
          animate={{ x: "320%" }}
          transition={{ duration: 1.6, ease: [0.3, 0, 0.7, 1], repeat: Infinity, repeatDelay: 3.4 }}
        />
      )}
    </span>
  );
}

const SEO = "#2fe06a";
const SEARCH = "#0b1a10";

export function SeoTag({ size = 16 }: { size?: number }) {
  const still = useReducedMotion();
  const ring = Math.max(1.5, Math.round(size * 0.1 * 2) / 2);
  const lens = size * 0.74;
  return (
    <span
      aria-label="SEO Student"
      className="relative isolate inline-flex shrink-0 items-center overflow-hidden rounded-full leading-none font-bold tracking-tight shadow-[0_0_0_var(--ring)_#fffdf7] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14)]"
      style={{
        height: size,
        gap: size * 0.2,
        paddingLeft: (size - lens) / 2,
        paddingRight: size * 0.38,
        marginInline: ring,
        fontSize: Math.max(8, size * 0.56),
        fontFamily: "var(--font-display)",
        color: CREAM,
        background: SEARCH,
        ["--ring" as string]: `${ring}px`,
      }}
    >
      <span className="grid shrink-0 place-items-center rounded-full" style={{ width: lens, height: lens, background: SEO, color: SEARCH }}>
        <motion.span
          className="grid place-items-center"
          animate={still ? undefined : { rotate: [0, -14, 10, 0], x: [0, -0.6, 0.6, 0] }}
          transition={{ duration: 1.4, ease: "easeInOut", repeat: Infinity, repeatDelay: 3.6 }}
        >
          <MagnifyingGlass weight="bold" size={lens * 0.62} />
        </motion.span>
      </span>
      <span>
        <span style={{ color: SEO }}>SEO</span> student
      </span>
      {!still && (
        <motion.i
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-[40%] -skew-x-12 bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.18),transparent)]"
          initial={{ x: "-120%" }}
          animate={{ x: "320%" }}
          transition={{ duration: 1.6, ease: [0.3, 0, 0.7, 1], repeat: Infinity, repeatDelay: 3.4, delay: 1.2 }}
        />
      )}
    </span>
  );
}

const STAGE = "#0b1a10";

export function HostTag({ size = 16, color = SEO }: { size?: number; color?: string }) {
  const still = useReducedMotion();
  const ring = Math.max(1.5, Math.round(size * 0.1 * 2) / 2);
  const mic = size * 0.74;
  return (
    <span
      aria-label="Host da Quinta Convida"
      className="relative isolate inline-flex shrink-0 items-center overflow-hidden rounded-full leading-none font-extrabold uppercase shadow-[0_0_0_var(--ring)_#fffdf7] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.14)]"
      style={{
        height: size,
        gap: size * 0.18,
        paddingLeft: (size - mic) / 2,
        paddingRight: size * 0.42,
        marginInline: ring,
        fontSize: Math.max(8, size * 0.5),
        letterSpacing: size * 0.04,
        fontFamily: "var(--font-display)",
        color: STAGE,
        background: color,
        ["--ring" as string]: `${ring}px`,
      }}
    >
      <span
        className="relative grid shrink-0 place-items-center rounded-full"
        style={{ width: mic, height: mic, background: STAGE, color }}
      >
        {!still && (
          <motion.i
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{ boxShadow: `0 0 0 ${Math.max(1, size * 0.06)}px ${color}` }}
            animate={{ scale: [1, 1.5], opacity: [0.9, 0] }}
            transition={{ duration: 1.6, ease: "easeOut", repeat: Infinity, repeatDelay: 1.2 }}
          />
        )}
        <Microphone weight="fill" size={mic * 0.6} />
      </span>
      <span>host</span>
    </span>
  );
}

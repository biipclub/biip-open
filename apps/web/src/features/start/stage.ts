import type { WeatherId } from "@connect/shared";
import { useLayoutEffect, useState, type RefObject } from "react";

export type Fall = "petals" | "embers" | "dust" | "rain" | "storm" | null;

export interface Way {
  dx: number;
  half: number;
  tall: number;
  foot: number;
}

export interface Portal {
  w: number;
  h: number;
  x: number;
  top: number;
  r: number;
  foot: number;
  left: number;
  right: number;
  sideFoot: number;
  sideR: number;
  ways: [Way, Way];
  bars: [string, string, string];
  curtain?: "tarde" | "noite";
  hall?: boolean;
}

export interface Place {
  id: string;
  back: string;
  layers: { src: string; x: number; y: number; float?: boolean }[];
}

const KINDS = [
  { kind: "sky", x: 1.4, y: 0.6 },
  { kind: "middle", x: 4, y: 1.8 },
  { kind: "float", x: 7, y: 3 },
  { kind: "sides", x: 8, y: 3.4 },
  { kind: "floor", x: 9, y: 4 },
  { kind: "front", x: 11, y: 4.6 },
];

export const FLOOR = KINDS[4]!;

const layered = (id: string, back: string, skip = ""): Place => ({
  id,
  back,
  layers: KINDS.filter((k) => k.kind !== skip).map((k) => ({
    src: `/biip/layers/${id}-${k.kind}.webp`,
    x: k.x,
    y: k.y,
    float: k.kind === "float",
  })),
});

const flat = (id: string, back: string, art = id): Place => ({
  id,
  back,
  layers: [{ src: `/biip/art/${art}.webp`, x: 5, y: 2.4 }],
});

const DAY = flat("arena", "#7c1c36");
const SUNSET = flat("por-do-sol", "#c94a55");
const NIGHT = flat("noite", "#2a1050");
const OLYMPUS = layered("olympus", "#7fb7dc");
const PORT = layered("port", "#07252b", "float");
const ECLIPSE = layered("eclipse", "#4a0610");

const portal = (
  [w, h, x, top, r, foot, left, right, sideFoot, sideR]: number[],
  bars: Portal["bars"],
  ways: number[][],
  extra: Pick<Portal, "curtain" | "hall"> = {},
): Portal => ({
  w: w!,
  h: h!,
  x: x!,
  top: top!,
  r: r!,
  foot: foot!,
  left: left!,
  right: right!,
  sideFoot: sideFoot!,
  sideR: sideR!,
  bars,
  ways: ways.map(([dx, half, tall, foot]) => ({ dx, half, tall, foot })) as [Way, Way],
  ...extra,
});

const IN_DAY = portal(
  [1774, 887, 887, 488, 65, 674, 350, 1421, 677, 56],
  ["#261426", "#554357", "#98879b"],
  [
    [0.5, 38, 113, 0],
    [0.5, 38, 113, 0],
  ],
  { hall: true },
);
const IN_SUNSET = portal(
  [1774, 887, 887, 442, 91, 672, 403, 1368, 675, 49],
  ["#351227", "#763022", "#f6a146"],
  [
    [8, 30, 119, 6],
    [-4.5, 30, 119, 6],
  ],
  { curtain: "tarde" },
);
const IN_NIGHT = portal(
  [1774, 887, 887, 420, 106, 655, 346, 1430, 660, 48],
  ["#230e2a", "#693455", "#e9975a"],
  [
    [0, 28, 124, 2],
    [-1, 28.5, 124, 2],
  ],
  { curtain: "noite" },
);
const IN_OLYMPUS = portal(
  [1672, 941, 836, 493, 82, 682, 368, 1304, 698, 45],
  ["#56281a", "#af6528", "#ffdc78"],
  [
    [0.5, 38, 126, 0],
    [0, 39, 126, 0],
  ],
);
const IN_PORT = portal(
  [1672, 941, 836, 508, 76, 677, 402, 1270, 691, 51],
  ["#071621", "#25404a", "#71a6a8"],
  [
    [0.5, 50, 120, 0],
    [1, 51, 120, 0],
  ],
);
const IN_ECLIPSE = portal(
  [1672, 941, 834, 501, 94, 723, 414, 1255, 734, 53],
  ["#200d1a", "#51222b", "#bd5c31"],
  [
    [1.5, 44, 124, 0],
    [1.5, 44, 124, 0],
  ],
);

const PORT_IN = flat("port-in", "#07252b", "port-portais");

export const PLACES: Record<WeatherId, { place: Place; inside: Place; portal: Portal; fall: Fall }> = {
  dia: { place: DAY, inside: DAY, portal: IN_DAY, fall: "dust" },
  sol: { place: ECLIPSE, inside: flat("eclipse-in", "#4a0610", "eclipse-portais"), portal: IN_ECLIPSE, fall: "embers" },
  tarde: { place: SUNSET, inside: SUNSET, portal: IN_SUNSET, fall: "dust" },
  noite: { place: NIGHT, inside: NIGHT, portal: IN_NIGHT, fall: "dust" },
  nublado: {
    place: OLYMPUS,
    inside: flat("olympus-in", "#7fb7dc", "olympus-portais"),
    portal: IN_OLYMPUS,
    fall: "petals",
  },
  chuva: { place: PORT, inside: PORT_IN, portal: IN_PORT, fall: "rain" },
  tempestade: { place: PORT, inside: PORT_IN, portal: IN_PORT, fall: "storm" },
};

export interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Spots {
  gate: Spot;
  left: Spot;
  right: Spot;
  wide: boolean;
  scale: number;
}

export const BLEED = 0.025;

function spotsOf(p: Portal, w: number, h: number): Spots {
  const bw = w * (1 + BLEED * 2);
  const bh = h * (1 + BLEED * 2);
  const s = Math.max(bw / p.w, bh / p.h);
  const bottom = h * (1 + BLEED);
  const box = (x: number, top: number, r: number, foot: number): Spot => ({
    left: w / 2 + (x - r - p.w / 2) * s,
    top: bottom - (p.h - top) * s,
    width: r * 2 * s,
    height: (foot - top) * s,
  });
  const side = (x: number, { dx, half, tall, foot }: Way) => box(x + dx, p.sideFoot + foot - tall, half, p.sideFoot + foot);
  const left = side(p.left, p.ways[0]);
  return { gate: box(p.x, p.top, p.r, p.foot), left, right: side(p.right, p.ways[1]), wide: left.left > 60, scale: s };
}

export function useSpots(ref: RefObject<HTMLElement | null>, weather: WeatherId) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const read = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [ref]);
  return size && spotsOf(PLACES[weather].portal, size.w, size.h);
}

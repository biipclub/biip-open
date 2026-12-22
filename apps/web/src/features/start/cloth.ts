import { frac, rgb, rnd } from "./pixels";
import type { WeatherId } from "@connect/shared";

type Ctx = CanvasRenderingContext2D;
type Tone = { light: string; face: string; body: string; fold: string; deep: string };
type Trim = { light: string; face: string; shade: string };

export interface Theme {
  id: "dia" | "olimpo" | "eclipse" | "porto" | "tarde" | "noite";
  cloth: Tone;
  trim: Trim;
  ink: string;
  text: string;
  drop: string;
  accent: string;
  wind: number;
  torn: number;
  wet?: boolean;
}

export const GOLD: Trim = { light: "#ffd98a", face: "#eda84e", shade: "#b56a30" };

const OLIMPO: Theme = {
  id: "olimpo",
  cloth: { light: "#fffaf0", face: "#f3e6cd", body: "#fbf1dd", fold: "#e8d6b8", deep: "#cdb492" },
  trim: { light: "#ffe08a", face: "#e9a93c", shade: "#b0702a" },
  ink: "#4a2c22",
  text: "#7d1f33",
  drop: "#e3c795",
  accent: "#b5611c",
  wind: 0.85,
  torn: 0,
};
const ECLIPSE: Theme = {
  id: "eclipse",
  cloth: { light: "#6b2a2c", face: "#451a20", body: "#2b1016", fold: "#1c090e", deep: "#14060a" },
  trim: { light: "#ffb347", face: "#b8501f", shade: "#6d2416" },
  ink: "#0d0306",
  text: "#ffdca0",
  drop: "#0d0306",
  accent: "#ff9a4d",
  wind: 1.15,
  torn: 1,
};
const PORTO: Theme = {
  id: "porto",
  cloth: { light: "#4f9c98", face: "#2f6f72", body: "#1d4d55", fold: "#143b44", deep: "#0e2b34" },
  trim: { light: "#e6dcb4", face: "#b3a177", shade: "#75694f" },
  ink: "#04161b",
  text: "#eafff4",
  drop: "#04161b",
  accent: "#9ff2df",
  wind: 0.8,
  torn: 0.7,
};
const TARDE: Theme = {
  id: "tarde",
  cloth: { light: "#e0523f", face: "#bb3037", body: "#8f1f35", fold: "#74182f", deep: "#5c1229" },
  trim: GOLD,
  ink: "#3a0c1a",
  text: "#ffeec2",
  drop: "#3a0c1a",
  accent: "#ffd98a",
  wind: 0.9,
  torn: 0,
};
const DIA: Theme = {
  id: "dia",
  cloth: { light: "#ff9a4a", face: "#e0692c", body: "#a5273f", fold: "#871c36", deep: "#6a152d" },
  trim: { light: "#fff1c3", face: "#ffb345", shade: "#b25928" },
  ink: "#391529",
  text: "#fff1c3",
  drop: "#4a1024",
  accent: "#ffd27a",
  wind: 1,
  torn: 0,
};
const NOITE: Theme = {
  id: "noite",
  cloth: { light: "#5f55c9", face: "#4034a0", body: "#291f73", fold: "#1f1659", deep: "#170f45" },
  trim: GOLD,
  ink: "#0e0830",
  text: "#fff0c9",
  drop: "#0e0830",
  accent: "#ffd98a",
  wind: 0.7,
  torn: 0,
};

export const THEMES: Record<WeatherId, Theme> = {
  dia: DIA,
  sol: ECLIPSE,
  tarde: TARDE,
  noite: NOITE,
  nublado: OLIMPO,
  chuva: { ...PORTO, wind: 1.1, wet: true },
  tempestade: { ...PORTO, wind: 1.9, torn: 1, wet: true },
};

export const TAIL = 24;
export const DROP = 15;
export const SPARE = 6;

const EMBER = 1;
const SHINE = 2;

export interface Shape {
  w: number;
  h: number;
  tail: number;
  laurel: "tall" | "short" | null;
}

export interface Cloth {
  image: ImageData;
  glow: Uint8Array;
  drips: number[];
}

const CREASES = [
  [0.3, 1.1],
  [0.62, 0.85],
  [0.98, 0.8],
  [1.32, 0.95],
] as const;

export function weave(theme: Theme, shape: Shape): Cloth {
  const { w, h, tail, laurel } = shape;
  const { cloth, trim, torn } = theme;
  const width = w + (tail + SPARE) * 2;
  const height = h + DROP + SPARE;
  const canvas = Object.assign(document.createElement("canvas"), { width, height });
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const ox = tail + SPARE;
  const dot = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(ox + x, y, 1, 1);
  };
  const cx = (w - 1) / 2;
  const away = (x: number) => Math.min(1, Math.abs(x - cx) / (w / 2));

  const pleats: [number, string][] = [
    [0.22, cloth.deep],
    [0.42, cloth.body],
    [0.58, cloth.face],
    [0.68, cloth.light],
    [0.86, cloth.face],
    [1, cloth.body],
  ];
  const foot = h + DROP;
  for (const side of [-1, 1])
    for (let y = 4; y < foot; y++) {
      const reach = 3 + (tail - 3) * Math.min(1, (y - 4) / (foot - 11)) ** 1.25;
      for (let out = -4; out < reach; out++) {
        const f = (out + 4) / (reach + 4);
        const strip = Math.floor(f * 6) + (side > 0 ? 40 : 10);
        const rip = torn ? Math.round(torn * (rnd(strip) * 20 + Math.abs(frac(f * 6) - 0.5) * 10)) : 0;
        const end = foot - Math.round(f * 4) - Math.round(4 * (1 - Math.abs(Math.sin(Math.PI * 2 * f)))) - rip;
        if (y >= end) continue;
        const left = end - y;
        const base = pleats.find(([to]) => f <= to)![1];
        const hem = torn
          ? left <= 2
            ? cloth.deep
            : base
          : left <= 2
            ? cloth.deep
            : left === 3
              ? trim.shade
              : left <= 5
                ? trim.face
                : base;
        dot(side < 0 ? -1 - out : w + out, y, hem);
      }
    }

  const topAt = (x: number) => 3 + Math.round(5 * (1 - away(x) ** 2));
  const rag = (x: number) => {
    if (!torn) return 0;
    const at = x / 9 + 50;
    const i = Math.floor(at);
    const f = at - i;
    const tooth = Math.abs(f - 0.5) * 2;
    const long = away(x) > 0.42 ? 11 : 3;
    return Math.round(torn * (rnd(i) * long - tooth * (3 + rnd(i + 90) * 5)) + rnd(x + 500) * 1.4);
  };
  const endAt = (x: number) => h - Math.round(7 * away(x) ** 2) + rag(x);
  const slant = (y: number) => Math.round(Math.min(1.1, y / h) ** 1.3 * 8);
  const small = Math.min(1, w / 140);
  const holes = torn
    ? [
        [w * 0.055 + 2, h * 0.62, 5 * small, 6 * small],
        [w * 0.94, h * 0.36, 4 * small, 7 * small],
        ...(theme.id === "eclipse" ? [[w * 0.965, h * 0.7, 3 * small, 3 * small]] : []),
      ]
    : [];
  const inHole = (x: number, y: number) =>
    holes.some(([a, b, rx, ry]) => ((x - a!) / rx!) ** 2 + ((y - b!) / ry!) ** 2 < 0.8 + rnd(x * 3 + y * 7) * 0.4);
  const inside = (x: number, y: number) => y >= topAt(x) && y < endAt(x) && x >= -slant(y) && x < w + slant(y) && !inHole(x, y);

  function clothAt(x: number, y: number) {
    const dx = Math.min(x, w - 1 - x) + 2;
    const dy = y - 3;
    const angle = Math.atan2(dy, dx);
    const far = Math.hypot(dx, dy);
    if (CREASES.some(([at, reach]) => far < h * reach && Math.abs(angle - at) < 0.055)) return cloth.fold;
    if (theme.id === "porto" && y % 13 === 9 && rnd(x + y) > 0.12) return cloth.fold;
    if (theme.id === "olimpo" && (x + y) % 9 === 0 && (x - y + 900) % 9 === 0) return cloth.fold;
    if (theme.id === "eclipse" && rnd(x * 1.7 + y * 31) > 0.95) return cloth.fold;
    return cloth.body;
  }

  for (let y = 3; y < height; y++)
    for (let x = -9; x < w + 9; x++) {
      if (!inside(x, y)) {
        if (inHole(x, y) && y >= topAt(x) && y < endAt(x)) ctx.clearRect(ox + x, y, 1, 1);
        continue;
      }
      const down = y - topAt(x);
      const up = endAt(x) - 1 - y;
      const border = !inside(x - 1, y) || !inside(x + 1, y) || !down || !up;
      let color: string;
      if (border) color = theme.ink;
      else if (down < 3) color = cloth.face;
      else if (down === 3) color = trim.shade;
      else if (torn) color = up < 3 ? cloth.deep : clothAt(x, y);
      else if (up === 5 && theme.id === "olimpo") color = trim.light;
      else if (up === 4) color = trim.face;
      else if (up === 3) color = trim.shade;
      else color = up < 3 ? cloth.face : clothAt(x, y);
      dot(x, y, color);
    }

  if (theme.id === "olimpo") {
    const key = ["111110", "100010", "101110", "100000"];
    for (let x = 12; x < w - 12; x++) {
      const row = topAt(x) + 4;
      key.forEach((line, i) => line[x % 6] === "1" && dot(x, row + i, trim.face));
    }
  }

  if (theme.id === "tarde")
    for (let x = 3; x < w - 4; x += 7) {
      const y = endAt(x + 1);
      dot(x + 1, y, trim.shade);
      for (let i = 1; i < 6; i++) for (let k = 0; k < 3; k++) dot(x + k, y + i, i === 1 ? trim.light : k === 1 ? trim.face : trim.shade);
    }

  if (theme.id === "dia")
    for (let x = 2, n = 0; x < w - 8; x += 10, n++) {
      const c = [trim.face, trim.light, cloth.light][n % 3]!;
      for (let i = 0; i < 6; i++) for (let k = i; k < 9 - i; k++) dot(x + k, endAt(x + 4) + i, k === i ? trim.light : c);
    }

  if (theme.id === "porto") {
    const patch = (x0: number, y0: number, a: number, b: number, tone: string) => {
      for (let y = 0; y < b; y++)
        for (let x = 0; x < a; x++) {
          const edge = !x || !y || x === a - 1 || y === b - 1;
          if (inside(x0 + x, y0 + y)) dot(x0 + x, y0 + y, edge ? ((x + y) % 3 ? cloth.deep : trim.light) : tone);
        }
    };
    patch(w - 14, Math.round(h * 0.62), 12, 11, cloth.face);
    patch(6, 14, 11, 12, "#3b5b4d");
  }

  if (laurel && !torn) {
    const tall = laurel === "tall";
    const top = tall ? 13 : h - 30;
    laurels(dot, w, top, tall ? Math.min(34, h - 27) : 19, tall ? 6 : 3, trim);
  }

  const image = ctx.getImageData(0, 0, width, height);
  outline(image, theme.ink);
  const glow = new Uint8Array(width * height);
  const alpha = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height && image.data[(y * width + x) * 4 + 3]! > 0;
  const drips: number[] = [];

  if (theme.id === "eclipse")
    for (let y = 12; y < height; y++)
      for (let x = 0; x < width; x++) {
        if (!alpha(x, y)) continue;
        const near = !alpha(x, y + 1) || !alpha(x, y + 2) || (holeEdge(x, y) && (!alpha(x + 1, y) || !alpha(x - 1, y) || !alpha(x, y - 1)));
        if (near) glow[y * width + x] = EMBER;
      }
  function holeEdge(x: number, y: number) {
    return holes.some(([a, b, rx, ry]) => Math.abs(x - ox - a!) < rx! + 3 && Math.abs(y - b!) < ry! + 3);
  }
  if (theme.id === "noite")
    for (let i = 0; i < 46; i++) {
      const x = Math.round(ox + 4 + rnd(i) * (w - 8));
      const y = Math.round(13 + rnd(i + 70) * (h - 24));
      glow[y * width + x] = SHINE;
    }
  if (theme.wet)
    for (let x = ox; x < ox + w; x++) {
      const y = endAt(x - ox);
      if (y > endAt(x - ox - 1) && y >= endAt(x - ox + 1)) drips.push(x, y);
    }
  return { image, glow, drips };
}

const LEAF = [
  [1, -1],
  [2, -1],
  [1, -2],
  [2, -2],
  [3, -2],
  [2, -3],
  [3, -3],
] as const;

function laurels(put: (x: number, y: number, c: string) => void, w: number, top: number, height: number, inset: number, trim: Trim) {
  const dot = (x: number, y: number, color: string) => {
    put(inset + x, top + y, color);
    put(w - 1 - inset - x, top + y, color);
  };
  const stem = (y: number) => 3 + Math.round(16 * (y / height - 0.42) ** 2);
  for (let y = 3; y < height; y++) dot(stem(y), y, trim.shade);
  for (let y = height - 2; y > 4; y -= 5)
    for (const side of [-1, 1]) for (const [x, up] of LEAF) dot(stem(y) + x * side, y + up, up === -3 ? trim.light : trim.face);
}

export function outline(image: ImageData, ink = "#2a0c14") {
  const { width: w, height: h, data } = image;
  const solid = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && data[(y * w + x) * 4 + 3]! > 0;
  const edge: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push((y * w + x) * 4);
  for (const at of edge) data.set([...rgb(ink), 255], at);
}

export interface Gust {
  at: number;
  force: number;
}

export function sway(x: number, y: number, w: number, h: number, inner: number, tail: number, t: number, wind: number, gust: Gust) {
  const cx = (w - 1) / 2;
  const loose = Math.min(1.15, y / (h - SPARE)) ** 1.3;
  const flap = Math.max(0, Math.abs(x - cx) - inner) / Math.max(1, tail);
  const breath = wind * (0.75 + 0.35 * Math.sin(t * 0.53) + 0.25 * Math.sin(t * 1.27 + 2));
  const far = (x - gust.at) / 26;
  const poke = gust.force * Math.exp(-far * far);
  const dx = Math.sin(t * 1.7 - y * 0.09 + (x < cx ? 0 : 0.9)) * (0.7 + flap * 2) * breath + poke * 1.2 * Math.sin(t * 9 - y * 0.2);
  const dy =
    Math.sin(x * 0.055 - t * 2.4) * 1.5 * breath +
    Math.sin(x * 0.12 - t * 3.7) * 0.5 * breath +
    poke * 3 * Math.sin(t * 8 - Math.abs(far) * 2);
  return [dx * loose, dy * loose] as const;
}

const LIGHT = [0.86, 0.93, 1, 1.07, 1.14];
const FIRE = [
  [92, 22, 14],
  [168, 44, 18],
  [240, 92, 28],
  [255, 160, 52],
  [255, 224, 128],
];

export function wave(from: Cloth, to: ImageData, tail: number, t: number, wind: number, gust: Gust) {
  const src = from.image;
  const { width: w, height: h } = src;
  const inner = (w - 1) / 2 - SPARE - tail;
  const lit = Math.min(1.5, 0.7 + wind * 0.4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [dx, dy] = sway(x, y, w, h, inner, tail, t, wind, gust);
      const sx = Math.round(x + dx);
      const sy = Math.round(y + dy);
      const at = (y * w + x) * 4;
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
        to.data[at + 3] = 0;
        continue;
      }
      const cell = sy * w + sx;
      const source = cell * 4;
      const kind = from.glow[cell];
      if (kind) {
        const beat = Math.sin(t * 3.1 + sx * 0.37) + Math.sin(t * 5.3 - sx * 0.19 + sy) * 0.7;
        if (kind === EMBER) {
          const c = FIRE[Math.max(0, Math.min(4, Math.round(2 + beat * 1.2)))]!;
          to.data.set([c[0]!, c[1]!, c[2]!, 255], at);
          continue;
        }
        if (beat > 0.2) {
          to.data.set(beat > 1 ? [255, 240, 201, 255] : [190, 170, 235, 255], at);
          continue;
        }
      }
      const fold = (Math.sin(x * 0.11 + y * 0.05 - t * 2.4) + 0.6 * Math.sin(x * 0.05 - y * 0.04 - t * 1.2)) * lit;
      const light = LIGHT[Math.max(0, Math.min(4, Math.round(2 + fold * 1.2 * (0.35 + Math.min(1, y / h) * 0.65))))]!;
      for (let c = 0; c < 3; c++) to.data[at + c] = src.data[source + c]! * light;
      to.data[at + 3] = src.data[source + 3]!;
    }
}

const CAP = [".ooooooo.", "ollllolgo", "olgggoggo", "olgggoggo", "ogggsogso", "ossssosso", ".ooooooo."];

export function extras(ctx: Ctx, theme: Theme, { w, h, tail }: Shape, cloth: Cloth, t: number) {
  const ox = tail + SPARE;
  const dot = (x: number, y: number, color: string, a = 1, b = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), a, b);
  };
  const metal: Record<string, string> = { o: theme.ink, l: theme.trim.light, g: theme.trim.face, s: theme.trim.shade };
  CAP.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (!metal[c]) return;
      dot(ox + x - 6, y + 1, metal[c]);
      dot(ox + w + 5 - x, y + 1, metal[c]);
    }),
  );

  if (theme.id === "olimpo")
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? ox - 2 : ox + w + 1;
      const at = (out: number) => x0 + out * side;
      for (let i = 0; i < 15; i++) {
        const y = 7 + i * 2.6;
        const s = Math.sin(t * 1.6 - i * 0.35) * (i / 9);
        const x = at(-2 + (i % 2 ? 2 : -1)) + s;
        dot(x - 1, y - 1, "#1f3a1c", 5, 4);
        dot(x, y, i % 3 ? "#4f8f35" : "#6db23f", 3, 2);
        dot(x, y, "#93d053");
      }
      for (const [out, y] of [
        [-4, 9],
        [1, 17],
        [-3, 27],
      ] as const) {
        const x = at(out) + Math.sin(t * 1.6 - y * 0.13) * (y / 30);
        dot(x - 1, y, "#7a2413", 5, 3);
        dot(x, y - 1, "#7a2413", 3, 5);
        dot(x, y, "#ff8a2b", 3, 3);
        dot(x + 1, y + 1, "#ffe08a");
      }
    }

  if (theme.id === "eclipse")
    for (let i = 0; i < 16; i++) {
      const up = frac(rnd(i) + t * (0.22 + rnd(i + 8) * 0.25));
      const x = ox + rnd(i + 20 + Math.floor(rnd(i) + t * 0.2)) * w + Math.sin(t * 2 + i) * 3;
      dot(x, h + 6 - up * (h * 0.7), up < 0.35 ? "#ffe080" : up < 0.7 ? "#ff8a34" : "#a83a1c");
    }

  if (theme.id === "noite")
    for (const [x, k] of [
      [ox + 7, 0],
      [ox + w - 8, 1.7],
    ] as const) {
      const s = Math.sin(t * 1.5 + k);
      for (let i = 0; i < 4; i++) dot(x + s * i * 0.25, h - 4 + i, theme.trim.shade);
      const lx = x + s * 1.4;
      const y = h;
      dot(lx - 2, y, theme.ink, 5, 1);
      dot(lx - 3, y + 1, theme.ink, 7, 9);
      dot(lx - 2, y + 1, theme.trim.face, 5, 1);
      dot(lx - 2, y + 3, Math.sin(t * 7 + k) + Math.sin(t * 11) > 0.4 ? "#ffcf5c" : "#ffb03a", 5, 5);
      dot(lx - 1, y + 4, "#fff3bd", 3, 3);
      dot(lx - 2, y + 9, theme.trim.shade, 5, 1);
    }

  if (cloth.drips.length)
    for (let i = 0; i < 9; i++) {
      const n = Math.floor(rnd(i + 3) * (cloth.drips.length / 2)) * 2;
      const f = frac(rnd(i) + t * (0.5 + rnd(i + 5) * 0.4));
      const y = cloth.drips[n + 1]! + (f < 0.4 ? 0 : ((f - 0.4) / 0.6) ** 2 * 20);
      dot(cloth.drips[n]!, y, "#b8fff2", 1, f < 0.4 ? 1 : 2);
    }
}

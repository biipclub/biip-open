import type { Clay, Outfit, WeatherId } from "@connect/shared";
import { CLAY } from "../../components/clay";
import { paint } from "../../lib/face";
import { SIDE } from "../../lib/character";
import { alpha, disc as circle, frac, rnd, TAU, type Put } from "../start/pixels";

export const UNIT = 1.5;
export const WIDE = 2.7;
export const TALL = 1.75;
export const UNDER = 16;

interface Frame {
  r: number;
  h: number;
  p: number;
  t: number;
  side: number;
  look: number;
  kick: number;
  gate?: { bars: [string, string, string]; open: boolean };
}

interface Pen {
  inn: Put;
  out: Put;
  buddy: (outfit: Outfit, clay: Clay, x: number, y: number, flip?: boolean, shade?: string, size?: number) => void;
}
type Scene = (pen: Pen, f: Frame) => void;

const disc = (put: Put, x: number, y: number, radius: number, color: string) => circle(put, x, y, radius, color, 2);
const back = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;

const rim = (r: number, h: number, k: number) => {
  const wall = h - r;
  const len = wall * 2 + Math.PI * r;
  const d = k * len;
  if (d < wall) return { x: -r, y: d, nx: -1, ny: 0 };
  if (d > len - wall) return { x: r, y: len - d, nx: 1, ny: 0 };
  const a = Math.PI - (d - wall) / r;
  return { x: Math.cos(a) * r, y: wall + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
};

const grille = (inn: Put, { r, h, gate, kick, t }: Frame, open: number) => {
  if (!gate || gate.open) return;
  const [ink, face, light] = gate.bars;
  const slam = kick < 1 ? (kick < 0.18 ? 1 - kick / 0.18 : kick < 0.55 ? 0 : (kick - 0.55) / 0.45) : 1;
  const shake = kick > 0.16 && kick < 0.5 ? Math.round(Math.sin(kick * 70)) * 2 : 0;
  const up = Math.round((h * 0.56 * open * slam + Math.sin(t * 2) * open) / 2) * 2;
  const rows = [18, 62, 106];
  for (const y of rows) {
    inn(-r, y - 2 + up, r * 2, 8, ink);
    inn(-r, y + up, r * 2, 4, face);
    inn(-r, y + 4 + up, r * 2, 2, light);
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 20 + shake;
    inn(x - 4, 8 + up, 8, h, ink);
    inn(x - 2, 8 + up, 4, h, face);
    inn(x - 2, 8 + up, 2, h, light);
    inn(x - 2, 2 + up, 4, 6, ink);
    inn(x - 2, 6 + up, 2, 4, light);
    for (const y of rows) {
      inn(x - 4, y - 2 + up, 8, 8, ink);
      inn(x - 2, y + up, 4, 4, "#f1ad58");
    }
  }
  if (kick > 0.16 && kick < 0.7)
    for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1;
      inn(s * (6 + (kick - 0.16) * 110 * rnd(i)), rnd(i + 5) * 14 * (kick - 0.1) * 3, 6, 4, alpha("#f4cf98", 0.75 - kick));
    }
};

const drapes = (inn: Put, { r, h, t }: Frame, open: number, tie: string) => {
  const knot = h * 0.42;
  for (let y = 0; y < h; y += 2) {
    const up = Math.max(0, (y - knot) / (h - knot));
    const shut = y < knot ? r * 0.66 : r * 0.7 * (1 - up ** 0.62);
    const aside = r * (y < knot ? 0.9 : 0.84 + 0.06 * Math.sin(up * 3));
    const edge = shut + (aside - shut) * open + Math.sin(t * 2.2 + y * 0.07) * (1.5 + open);
    for (const s of [-1, 1])
      for (let x = Math.max(0, edge); x < r; x += 2) {
        const fold = Math.floor((x - edge) / 4 + Math.sin(y * 0.05 + t * 1.4) * 0.6 + 40) % 5;
        const c = y > knot - 3 && y < knot + 4 ? tie : ["#e0483f", "#b52438", "#8d1732", "#a81f36", "#6f1029"][fold]!;
        inn(s < 0 ? -x - 2 : x, y, 2, 2, x - edge < 2 ? "#5a0d24" : c);
      }
  }
  for (let x = -r; x < r; x += 2) {
    const drop = 9 + Math.abs(Math.sin((x / r) * 4.7)) * 9;
    inn(x, h - drop, 2, drop, Math.floor(x / 6) % 2 ? "#a81f36" : "#8d1732");
    inn(x, h - drop - 2, 2, 2, tie);
  }
};

const opened = (p: number) => {
  const k = Math.max(0, Math.min(1, (p - 0.12) / 0.88));
  return k * k * (3 - 2 * k);
};

const duskShow: Scene = ({ inn, out, buddy }, f) => {
  const { r, h, p, t, look, kick } = f;
  const o = opened(p);
  const bands = ["#ffe28a", "#ffc65a", "#ffa347", "#f97b45", "#dd5450", "#a93a5e"];
  for (let y = 0; y < h; y += 4) inn(-r, y, r * 2, 4, bands[Math.min(5, Math.floor((y / h) * 6 + (y % 8 ? 0.2 : -0.2)))]!);
  const sun = h * (0.86 - 0.3 * o);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + t * 0.35;
    for (let k = 34; k < 96; k += 4)
      inn(Math.cos(a) * k - k * 0.05, sun + Math.sin(a) * k, 2 + k * 0.1, 4, alpha("#fff1a8", 0.5 * (1 - k / 100)));
  }
  disc(inn, 0, sun, 30, "#ffd35c");
  disc(inn, 0, sun, 25, "#fff0a6");
  for (let y = 0; y < 30; y += 2) {
    inn(-r, y + 10, r * 2, 2, y > 26 ? "#ffd98a" : y % 6 ? "#a5325a" : "#c2486a");
    const w = 26 - y * 0.6 + Math.sin(t * 4 + y) * 6;
    if (y % 4 === 0) inn(-w / 2 + Math.sin(t * 2 + y) * 4, y + 10, w, 2, "#ffd98a");
  }
  inn(-r, 0, r * 2, 12, "#7a3a22");
  inn(-r, 10, r * 2, 2, "#c9763c");
  for (let x = -r; x < r; x += 14) inn(x, 0, 2, 10, "#5a2616");
  const beat = Math.abs(Math.sin(t * 5));
  for (const s of [-1, 1])
    buddy(
      s < 0 ? { head: "louros", clothes: "toga-vermelha", hand: "ramo" } : { head: "tiara", clothes: "toga-roxa", hand: "calice" },
      s < 0 ? "coral" : "rose",
      s * 39,
      9 + (s < 0 ? beat : 1 - beat) * 12 * o,
      s > 0,
      undefined,
      64,
    );
  buddy(
    { head: "chapeu", clothes: "tunica", hand: "lira" },
    "ember",
    look * 5 + Math.sin(t * 2.5) * 3,
    12 + beat * 5,
    look < 0,
    undefined,
    64,
  );
  grille(inn, f, o);
  drapes(inn, f, o, "#ffd35c");
  for (let i = 0; i < 9; i++) {
    const q = frac(rnd(i + 4) + t * 0.24);
    const a = o * Math.sin(q * Math.PI);
    const x = (rnd(i + 12) - 0.5) * r * 2.4 + Math.sin(t * 2 + i * 2) * 8;
    const y = h * 0.62 + q * h * 0.85;
    if (a < 0.1) continue;
    const c = alpha(["#ffe58b", "#ff9a5c", "#ffffff"][i % 3]!, a);
    const ink = alpha("#4a1024", a);
    out(x - 2, y - 2, 12, 10, ink);
    out(x + 4, y, 8, 26, ink);
    out(x + 4, y + 16, 16, 10, ink);
    out(x, y, 8, 6, c);
    out(x + 6, y, 4, 24, c);
    out(x + 6, y + 18, 12, 6, c);
  }
  for (let i = 0; i < 26 && kick < 1; i++) {
    const a = 0.2 + (i / 26) * 2.7;
    const d = kick * (70 + rnd(i) * 60);
    out(Math.cos(a) * d, h * 0.5 + Math.sin(a) * d - kick * kick * 70, 6, 4, alpha(i % 2 ? "#e8304a" : "#ff8a9a", 1 - kick));
  }
};

const CASTLE = [
  [-34, 0],
  [-34, 44],
  [-22, 44],
  [-22, 34],
  [-8, 34],
  [-8, 50],
  [8, 50],
  [8, 34],
  [22, 34],
  [22, 44],
  [34, 44],
  [34, 0],
  [-34, 0],
] as const;

const nightShow: Scene = ({ inn, out, buddy }, f) => {
  const { r, h, p, t, look, kick } = f;
  const o = opened(p);
  const sky = ["#5a3fa8", "#46319a", "#352587", "#271b6e", "#1a1254"];
  for (let y = 0; y < h; y += 4) inn(-r, y, r * 2, 4, sky[Math.min(4, Math.floor((y / h) * 5 + (y % 8 ? 0.2 : -0.2)))]!);
  for (let i = 0; i < 46; i++)
    if (Math.sin(t * 2.6 + i * 2) > -0.4) inn((rnd(i) - 0.5) * r * 2, h * 0.3 + rnd(i + 40) * h * 0.7, 2, 2, i % 5 ? "#cfc0ff" : "#fff0c9");
  const mx = r * 0.5;
  const my = h * (0.3 + 0.42 * o);
  disc(inn, mx, my, 27, alpha("#fff0c0", 0.14));
  disc(inn, mx, my, 20, "#fff0c0");
  disc(inn, mx + 5, my + 6, 4, "#e2cd92");
  disc(inn, mx - 8, my - 4, 5, "#e2cd92");
  disc(inn, mx + 4, my - 10, 3, "#e2cd92");
  const cy = h * 0.5;
  const cx = -r * 0.3;
  const drawn = Math.max(0, o * 1.3 - 0.3) * (CASTLE.length - 1);
  for (let i = 0; i < CASTLE.length - 1; i++) {
    const a = CASTLE[i]!;
    const b = CASTLE[i + 1]!;
    const k = Math.max(0, Math.min(1, drawn - i));
    if (!k) break;
    const n = Math.ceil((Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) * k);
    for (let j = 0; j < n; j++) {
      const q = (j * 4) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      inn(cx + a[0] + (b[0] - a[0]) * q, cy + a[1] + (b[1] - a[1]) * q, 2, 2, "#8f86e8");
    }
    const s = Math.sin(t * 4 + i) > 0.4 ? 6 : 4;
    inn(cx + a[0] - s / 2, cy + a[1] - s / 2, s, s, "#fff6d8");
  }
  const dash = frac(t * 0.38);
  if (dash < 0.3 && o > 0.6)
    for (let i = 0; i < 14; i++)
      inn(r - (dash / 0.3) * r * 2.3 + i * 4, h * 0.98 - (dash / 0.3) * h * 0.4 + i * 2, 4, 2, alpha("#ffffff", 1 - i / 14));
  for (let x = -r; x < r; x += 2) {
    const hill = 26 + Math.sin(x * 0.06) * 7 + Math.sin(x * 0.17) * 3;
    inn(x, 0, 2, hill, "#150d3d");
    inn(x, hill - 2, 2, 2, "#4a3a9a");
  }
  const lx = r * 0.12 + look * r * 0.45;
  buddy(
    { head: "oculos", clothes: "manto-azul", hand: "tocha", cape: "azul" },
    "sky",
    lx,
    18 + Math.abs(Math.sin(t * 3)) * 3,
    look < 0,
    undefined,
    64,
  );
  const fire = lx + (look < 0 ? 19 : -19);
  disc(inn, fire, 48, 26 + Math.sin(t * 11) * 2, alpha("#ffb84a", 0.16 * o));
  disc(inn, fire, 48, 16 + Math.sin(t * 9) * 2, alpha("#ffd98a", 0.22 * o));
  for (let i = 0; i < 9; i++) {
    const x = Math.sin(t * (0.5 + rnd(i) * 0.5) + i * 2) * r * 0.85;
    const y = 20 + Math.abs(Math.sin(t * 0.7 + i)) * 46;
    if (Math.sin(t * 5 + i * 3) > -0.2) {
      inn(x - 2, y - 2, 6, 6, alpha("#ffe27a", 0.3));
      inn(x, y, 2, 2, "#fff6b0");
    }
  }
  grille(inn, f, o);
  drapes(inn, f, o, "#ffcf62");
  for (let i = 0; i < 5; i++) {
    const cycle = t * 0.5 + i * 0.23 + (kick < 1 ? kick : 0);
    const q = frac(cycle);
    const n = Math.floor(cycle) + i * 7;
    const x = (rnd(n) - 0.5) * r * 2.5;
    const top = h * (1.08 + rnd(n + 3) * 0.4);
    const c = ["#ffd35c", "#ff7ab0", "#7ce4ff", "#c79bff"][n % 4]!;
    if (q < 0.25) {
      const y = h * 0.95 + (top - h * 0.95) * (q / 0.25);
      out(x, y, 4, 8, alpha("#fff3bd", o));
      out(x, y - 10, 2, 8, alpha(c, o * 0.6));
      continue;
    }
    const k = (q - 0.25) / 0.75;
    for (let j = 0; j < 20; j++) {
      const a = (j / 20) * TAU;
      for (const m of [1, 0.62, 0.3]) {
        const d = (1 - (1 - k) ** 3) * 42 * m;
        out(
          x + Math.cos(a) * d,
          top + Math.sin(a) * d - k * k * 16,
          m === 1 ? 4 : 2,
          m === 1 ? 4 : 2,
          alpha(m === 1 ? c : "#fff3bd", o * (1 - k)),
        );
      }
    }
  }
};

const day: Scene = ({ inn, out, buddy }, { r, h, p, t, side }) => {
  const tones = ["#fff1a8", "#ffd35c", "#ffb03a", "#f0812c", "#c4482c", "#7a2030"];
  tones.forEach((_, i) => disc(inn, 0, 2, (tones.length - i) * (h / 5.2) * p, alpha(tones[tones.length - 1 - i]!, 0.75)));
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI + Math.sin(t * 0.7) * 0.1;
    for (let k = 8; k < h * p; k += 3) inn(Math.cos(a) * k, Math.sin(a) * k, 2, 2, alpha("#fff6c9", 0.5 - k / h / 2.4));
  }
  const e = back(p);
  const hop = Math.abs(Math.sin(t * 6)) * 5 * p;
  buddy(
    side < 0
      ? { head: "legionario", clothes: "toga-vermelha", hand: "gladio", shield: "parma" }
      : { head: "centuriao", clothes: "armadura", hand: "corneta" },
    side < 0 ? "mustard" : "coral",
    side * r * 2.4 * (1 - e),
    hop,
    side > 0,
  );
  for (const s of [-1, 1]) {
    const x = s * (r + 13);
    const base = h * 0.5;
    const tall = 44 * e;
    out(x, base, 2, tall, "#5f2a1c");
    out(x - 1, base + tall, 4, 3, "#ffdf7a");
    for (let k = 0; k < 13 * p; k++) {
      const y = base + tall - 13 + Math.sin(t * 7 - k * 0.8) * (k / 4);
      const slim = k > 9 ? (k - 9) * 3 : 0;
      out(x + (s > 0 ? 2 + k * 2 : -2 - k * 2), y + slim / 2, 2, 11 - slim, k % 4 === 3 ? "#ffd35c" : s > 0 ? "#d2343f" : "#e8622c");
    }
  }
  for (let i = 0; i < 26; i++) {
    const f = frac(rnd(i) + t * (0.35 + rnd(i + 9) * 0.25));
    const x = (rnd(i + 30) - 0.5) * r * 4.4 + Math.sin(t * 3 + i) * 4;
    if (p > 0.5)
      out(
        x,
        h * 1.5 - f * h * 1.6,
        i % 2 ? 4 : 2,
        Math.sin(t * 9 + i) > 0 ? 3 : 1,
        alpha(["#ffd35c", "#d2343f", "#fff1c3", "#f0812c"][i % 4]!, (p - 0.5) * 2 * (1 - f * 0.6)),
      );
  }
};

const dusk: Scene = ({ inn, out, buddy }, { r, h, p, t, side }) => {
  const shut = p < 0.5 ? r * 2 * p : r * (1 - (p - 0.5) * 1.72);
  if (p >= 0.5) {
    for (let y = 0; y < h; y += 4)
      inn(-r, y, r * 2, 4, alpha(["#ffe58b", "#ffcf62", "#ffb347", "#f58a35", "#d85a30"][Math.min(4, Math.floor((y / h) * 5))]!, 0.85));
    disc(inn, 0, h * 0.62, 15, "#fff0a0");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + t * 0.4;
      for (let k = 18; k < 26; k += 2) inn(Math.cos(a) * k, h * 0.62 + Math.sin(a) * k, 2, 2, "#fff0a0");
    }
    buddy(
      side < 0 ? { head: "chapeu", clothes: "tunica", hand: "lira" } : { head: "louros-ouro", clothes: "toga-roxa", hand: "calice" },
      side < 0 ? "ember" : "lilac",
      Math.sin(t * 2.4) * 3,
      Math.abs(Math.sin(t * 4.8)) * 2,
      Math.sin(t * 1.2) > 0,
    );
  }
  for (const s of [-1, 1])
    for (let k = 0; k < shut; k += 2) {
      const f = k / Math.max(1, shut);
      const c = ["#7d1530", "#a81f38", "#d23a45", "#a81f38"][Math.floor(k / 3 + Math.sin(t * 2)) & 3]!;
      const pinch = p > 0.5 ? Math.sin(f * 1.6) * 12 * (p - 0.5) * 2 : 0;
      const x = s < 0 ? -r + k : r - k - 2;
      inn(x, pinch, 2, h - pinch, c);
      inn(x, pinch, 2, 4, "#ffcf62");
      inn(x, h - 12 - Math.abs(Math.sin(k * 0.35)) * 4, 2, 14, "#8c1a33");
    }
  for (let i = 0; i < 7; i++) {
    const f = frac(rnd(i + 4) + t * 0.28);
    const a = Math.min(1, (p - 0.5) * 2) * Math.sin(f * Math.PI);
    if (a <= 0) continue;
    const x = (rnd(i + 12) - 0.5) * r * 2.6 + Math.sin(t * 2 + i * 2) * 6;
    const y = h * 0.55 + f * h * 1;
    const c = alpha(i % 2 ? "#ffe58b" : "#ff9a5c", a);
    const ink = alpha("#4a1024", a);
    out(x - 2, y - 2, 9, 8, ink);
    out(x + 2, y, 6, 16, ink);
    out(x + 2, y + 8, 10, 6, ink);
    out(x, y, 5, 4, c);
    out(x + 4, y, 2, 12, c);
    out(x + 4, y + 10, 6, 2, c);
    if (i % 3 === 0) out(x + 8, y + 5, 2, 6, c);
  }
};

const night: Scene = ({ inn, out, buddy }, { r, h, p, t, side }) => {
  for (let y = 0; y < h; y += 4)
    inn(-r, y, r * 2, 4, alpha(["#3b2a9a", "#2f2184", "#241a6c", "#1a1254"][Math.min(3, Math.floor((y / h) * 4))]!, p * 0.95));
  for (let i = 0; i < 22; i++)
    if (Math.sin(t * 3 + i * 2) > -0.2) inn((rnd(i) - 0.5) * r * 2, h * 0.3 + rnd(i + 40) * h * 0.7, 2, 2, alpha("#e7dcff", p));
  const my = h * (0.25 + 0.5 * back(p));
  disc(inn, -side * r * 0.35, my, 11 * p, "#fff0c0");
  disc(inn, -side * r * 0.35 + 5, my + 3, 9 * p, "#241a6c");
  buddy(
    side < 0 ? { head: "tiara", clothes: "manto-azul", hand: "tocha" } : { head: "oculos", clothes: "manto-roxo", hand: "coruja" },
    side < 0 ? "sky" : "lilac",
    0,
    -58 * (1 - back(p)),
    side > 0,
  );
  const glow = Math.sin(t * 8) * 2;
  if (p > 0.7 && side < 0) disc(inn, r * 0.72, 38, 5 + glow, alpha("#ffcf5c", 0.35));
  for (let i = 0; i < 4; i++) {
    const cycle = t * 0.62 + i * 0.27;
    const f = frac(cycle);
    const n = Math.floor(cycle) + i * 7;
    const x = (rnd(n) - 0.5) * r * 3.2;
    const top = h * (1.15 + rnd(n + 3) * 0.32);
    const c = ["#ffd35c", "#ff7ab0", "#7ce4ff", "#c79bff"][n % 4]!;
    if (f < 0.3) {
      const y = h + (top - h) * (f / 0.3);
      out(x, y, 2, 5, alpha("#fff3bd", p));
      out(x, y - 5, 2, 4, alpha(c, p * 0.6));
    } else {
      const k = (f - 0.3) / 0.7;
      for (let j = 0; j < 16; j++) {
        const a = (j / 16) * TAU;
        for (const q of [1, 0.6]) {
          const d = (1 - (1 - k) ** 3) * 23 * q;
          out(x + Math.cos(a) * d, top + Math.sin(a) * d - k * k * 9, 2, 2, alpha(q === 1 ? c : "#fff3bd", p * (1 - k)));
        }
      }
    }
  }
};

const olympus: Scene = ({ inn, out, buddy }, { r, h, p, t, side }) => {
  for (let i = -3; i < 6; i++)
    for (let y = 0; y < h; y += 2) inn(-r + i * 13 + y * 0.45 + Math.sin(t) * 3, y, 6, 2, alpha(i % 2 ? "#fff6cf" : "#ffe08a", 0.5 * p));
  const e = back(p);
  const lift = 7 + Math.sin(t * 2.6) * 4;
  const by = lift + h * (1 - e);
  buddy(
    side < 0
      ? { head: "louros-ouro", clothes: "toga", cape: "asas", hand: "lira" }
      : { head: "asas", clothes: "armadura-ouro", cape: "asas", hand: "corneta" },
    side < 0 ? "rose" : "mustard",
    0,
    by,
    side > 0,
  );
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + t * 1.5;
    inn(Math.cos(a) * 13, by + 57 + Math.sin(a) * 4, 3, 2, i % 3 ? "#ffd35c" : "#fff8d8");
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = s * (4 + i * 8 * p + Math.sin(t * 1.3 + i) * 2);
      const rad = (9 - i * 0.8) * p;
      disc(out, x, rad * 0.4 - 3, rad, "#d9c8ee");
      disc(out, x - 1, rad * 0.4, rad * 0.86, "#ffffff");
    }
  for (let i = 0; i < 3; i++) {
    const f = frac(t * 0.34 + i / 3);
    const s = i % 2 ? 1 : -1;
    const x = s * f * r * 2.5;
    const y = h * 0.45 + Math.sin(f * 2.2) * h * 0.95;
    const flap = Math.floor(t * 11 + i) % 3;
    const c = alpha("#ffffff", p * Math.min(1, f * 6) * (1 - Math.max(0, f - 0.8) * 5));
    out(x - 3, y, 7, 3, c);
    out(x + s * 4, y + 2, 3, 2, c);
    out(x + s * 7, y + 2, 2, 1, alpha("#ff9a3c", p));
    for (const w of [-1, 1]) out(x + w * 3 - 1, y + (flap === 0 ? 3 : flap === 1 ? 1 : -3), 4, 3, c);
  }
};

const sea: Scene = ({ inn, out, buddy }, { r, h, p, t, side, kick }) => {
  const level = Math.min(38, h * 0.4) * back(p);
  const surf = (x: number) => level + Math.sin(x * 0.16 + t * 4) * 3 + Math.sin(x * 0.07 - t * 2.6) * 2;
  const bob = Math.sin(t * 2.4) * 3;
  buddy(
    side < 0 ? { head: "chapeu", clothes: "bolsa", hand: "lanca" } : { head: "oculos", clothes: "tunica", hand: "pergaminho" },
    side < 0 ? "sage" : "sky",
    Math.sin(t * 1.1) * 4,
    level - 15 + bob,
    side > 0,
  );
  for (let x = -r; x < r; x += 2) {
    const top = surf(x);
    inn(x, 0, 2, top, alpha("#0f7f92", 0.78 * p));
    inn(x, 0, 2, top * 0.5, alpha("#0a4f6b", 0.5 * p));
    inn(x, top - 3, 2, 3, alpha("#8ff5e6", p));
    if (Math.sin(x * 0.4 + t * 3) > 0.5) inn(x, top - 9, 4, 2, alpha("#d8fff8", 0.7 * p));
  }
  for (let i = 0; i < 9; i++) {
    const f = frac(rnd(i) + t * 0.5);
    inn((rnd(i + 8) - 0.5) * r * 1.8, f * level, 2, 2, alpha("#c9fff5", p * (1 - f)));
  }
  for (let x = -r - 14; x < r + 14; x += 2) {
    const spill = Math.max(0, 1 - Math.abs(x) / (r + 14)) * 7 * p + Math.sin(x * 0.5 + t * 6) * 1.5;
    if (p > 0.4) {
      out(x, -spill, 2, spill + 2, alpha("#2bb3b8", 0.75 * p));
      out(x, -spill, 2, 2, alpha("#dcfffa", p));
    }
  }
  const leap = frac(t * 0.42);
  if (p > 0.8 && leap < 0.62) {
    const k = leap / 0.62;
    const x = side * (-r * 0.7 + k * r * 2.1);
    const y = level + Math.sin(k * Math.PI) * h * 0.72;
    const dive = Math.cos(k * Math.PI);
    out(x - 6, y - 2, 11, 6, "#0a2c3c");
    out(x - 5, y - 1, 9, 4, "#ff9d3c");
    out(x - 5, y - 1, 9, 2, "#ffd27a");
    out(x + side * 5, y, 2, 2, "#0a2c3c");
    out(x - side * 9, y + dive * -4, 4, 6, "#ff7a2c");
    for (let i = 0; i < 5; i++) out(x - side * i * 5, y - 7 - i * 4 * (1 - k), 2, 2, alpha("#c9fff5", 1 - i / 5));
  }
  const splash = Math.max(0, 1 - kick);
  for (let i = 0; i < 22 && splash > 0; i++) {
    const a = 0.3 + (i / 22) * 2.5;
    const d = kick * (46 + rnd(i) * 30);
    out(Math.cos(a) * d, level * 0.6 + Math.sin(a) * d - kick * kick * 40, 3, 4, alpha("#bff9f0", splash));
  }
};

const storm: Scene = ({ inn, out, buddy }, { r, h, p, t, side, kick }) => {
  const beat = frac(t * 0.95);
  const flash = p > 0.6 && (beat < 0.09 || (beat > 0.15 && beat < 0.2)) ? 1 : 0;
  inn(-r, 0, r * 2, h, flash ? "#d9f7ff" : alpha("#071a26", 0.82 * p));
  for (let i = 0; i < 14; i++)
    inn((frac(rnd(i) - t * 0.3) - 0.5) * r * 2, h - frac(rnd(i + 5) + t * 1.6) * h, 2, 7, alpha("#8fd8e8", 0.55 * p));
  buddy(
    side < 0
      ? { head: "asas", clothes: "manto-azul", hand: "lanca", shield: "parma" }
      : { head: "coroa", clothes: "manto-roxo", hand: "estandarte" },
    side < 0 ? "sky" : "lilac",
    flash ? (rnd(Math.floor(t * 30)) - 0.5) * 4 : 0,
    -62 * (1 - back(p)),
    side > 0,
    flash ? "#0b1c2b" : undefined,
  );
  const n = Math.floor(t * 14);
  for (let a = 0; a < 3; a++) {
    const from = frac(t * (0.22 + a * 0.07) + a / 3);
    for (let k = 0; k < 16; k++) {
      const q = from + (k / 16) * 0.24;
      if (q > 1 || q > p * 1.1) break;
      const o = rim(r + 2, h + 2, q);
      const j = (rnd(n + k * 3 + a * 20) - 0.5) * 9;
      out(o.x + o.nx * j, o.y + o.ny * j, 3, 3, alpha(k % 3 ? "#8ff0ff" : "#ffffff", p));
    }
  }
  if (flash) {
    let x = side * 6;
    for (let y = h * 1.7; y > h; y -= 4) {
      out(x, y, 3, 6, "#f2feff");
      out(x - 2, y, 7, 4, "#8ff0ff66");
      x += (rnd(y + Math.floor(t)) - 0.5) * 11;
    }
  }
  for (let i = 0; i < 20 && kick < 1; i++) {
    const a = (i / 20) * TAU;
    out(Math.cos(a) * kick * 60, h * 0.5 + Math.sin(a) * kick * 60, 3, 3, alpha("#bdf6ff", 1 - kick));
  }
};

const eclipse: Scene = ({ inn, out }, { r, h, p, t, side, look, kick }) => {
  inn(-r, 0, r * 2, h, alpha("#120409", 0.93 * p));
  const e = back(p);
  const y = h * 0.52 + Math.sin(t * 1.7) * 2;
  const blink = frac(t * 0.31 + (side > 0 ? 0.4 : 0)) < 0.045;
  const roar = Math.max(0, 1 - kick);
  for (const s of [-1, 1])
    for (let k = 0; k < 11; k++) {
      const x = s * (5 + k * 1.9);
      const tall = blink ? 2 : (11 - Math.abs(k - 5) * 1.5) * e;
      const lean = k * 0.7;
      inn(x - 1, y + lean - tall / 2 - 2, 2, tall + 4, "#7a1410");
      inn(x - 1, y + lean - tall / 2, 2, tall, k > 2 && k < 8 ? "#ffd34a" : "#ff7a1e");
      if (Math.abs(k - 5 - look * s * 3) < 1.4 && !blink) inn(x - 1, y + lean - tall / 2 + 1, 2, tall - 2, "#1a0505");
    }
  const jaw = (6 + Math.sin(t * 3) * 2 + roar * 14) * p;
  for (let x = -20; x < 20; x += 2) {
    const curve = (1 - (x / 20) ** 2) * jaw;
    inn(x, h * 0.26 - curve, 2, curve + 2, "#ff5a1a");
    inn(x, h * 0.26 - curve * 0.7, 2, curve * 0.6, "#ffc23c");
    if (Math.floor((x + 20) / 5) % 2 === 0) inn(x, h * 0.26 - 3 + ((x + 20) % 5), 2, 5, "#120409");
  }
  const f = Math.floor(t * 12);
  for (let i = 0; i < 46; i++) {
    const q = i / 45;
    if (Math.abs(q - 0.5) > p * 0.52) continue;
    const o = rim(r + 1, h + 1, q);
    const tall = 5 + rnd(f + i * 7) * 13 + roar * 16;
    for (let k = 0; k < tall; k += 3) {
      const m = k / tall;
      out(o.x + o.nx * k * 0.75, o.y + o.ny * k * 0.5 + k * 0.7, 3, 4, m < 0.3 ? "#ffe07a" : m < 0.6 ? "#ff8a2a" : "#d2331a");
    }
  }
  for (let i = 0; i < 18; i++) {
    const g = frac(rnd(i) + t * (0.4 + rnd(i + 3) * 0.3));
    out(
      (rnd(i + 20) - 0.5) * r * 3 + Math.sin(t * 3 + i) * 4,
      h * 0.2 + g * h * 1.4,
      2,
      2,
      alpha(i % 2 ? "#ffd34a" : "#ff6a2a", p * (1 - g)),
    );
  }
};

const OMENS: Record<WeatherId, Scene> = {
  dia: day,
  sol: eclipse,
  tarde: dusk,
  noite: night,
  nublado: olympus,
  chuva: sea,
  tempestade: storm,
};

const friends = new Map<string, HTMLCanvasElement>();
function friend(outfit: Outfit, clay: Clay, shade?: string) {
  const key = `${clay}${shade ?? ""}${JSON.stringify(outfit)}`;
  let canvas = friends.get(key);
  if (!canvas) {
    canvas = Object.assign(document.createElement("canvas"), { width: SIDE, height: SIDE });
    const ctx = canvas.getContext("2d")!;
    paint(ctx, outfit, CLAY[clay]);
    if (shade) {
      ctx.globalCompositeOperation = "source-in";
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, SIDE, SIDE);
    }
    friends.set(key, canvas);
  }
  return canvas;
}

export function drawOmen(ctx: CanvasRenderingContext2D, mood: WeatherId, f: Frame) {
  const { width: w, height } = ctx.canvas;
  const cx = w / 2;
  const floor = height - UNDER;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, height);
  ctx.imageSmoothingEnabled = false;
  const arch = new Path2D();
  for (let y = 0; y < f.h; y += 2) {
    const over = y - (f.h - f.r);
    const half = over > 0 ? Math.sqrt(Math.max(0, f.r * f.r - over * over)) : f.r;
    arch.rect(Math.round(cx - half), Math.round(floor - y - 2), Math.round(half * 2), 2);
  }
  const rect: Put = (x, y, rw, rh, c) => {
    if (rh <= 0 || rw <= 0) return;
    ctx.fillStyle = c;
    ctx.fillRect(
      Math.round((cx + x) / 2) * 2,
      Math.round((floor - y - rh) / 2) * 2,
      Math.max(2, Math.round(rw / 2) * 2),
      Math.max(2, Math.round(rh / 2) * 2),
    );
  };
  const within = (run: () => void) => {
    ctx.save();
    ctx.clip(arch);
    run();
    ctx.restore();
  };
  const late: (() => void)[] = [];
  const scene = f.gate && mood === "tarde" ? duskShow : f.gate && mood === "noite" ? nightShow : OMENS[mood];
  scene(
    {
      inn: (...a) => within(() => rect(...a)),
      out: (...a) => void late.push(() => rect(...a)),
      buddy: (outfit, clay, x, y, flip, shade, wish) =>
        within(() => {
          const size = wish ?? Math.round(Math.min(SIDE, f.r * 2.9));
          ctx.translate(Math.round(cx + x), Math.round(floor - y - size * 0.93));
          if (flip) ctx.scale(-1, 1);
          ctx.drawImage(friend(outfit, clay, shade), -size / 2, 0, size, size);
        }),
    },
    f,
  );
  late.forEach((run) => run());
}

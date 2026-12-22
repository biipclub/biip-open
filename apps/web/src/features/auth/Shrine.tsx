import type { WeatherId } from "@connect/shared";
import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { outline, THEMES, type Theme } from "../start/cloth";
import { disc, rnd, type Put } from "../start/pixels";

const TOP = 38;
const SIDE = 15;
const FOOT = 12;
const FRAME_MS = 1000 / 24;

const ink: Record<Theme["id"], string> = {
  dia: "#391529",
  olimpo: "#4a2c22",
  eclipse: "#0d0306",
  porto: "#120a07",
  tarde: "#3a0c1a",
  noite: "#0e0830",
};

function still(id: Theme["id"], r: Put, W: number, H: number) {
  const mid = Math.floor(W / 2);
  if (id === "olimpo") {
    r(0, 0, W, H, "#fbf1dd");
    for (let i = 0; i < 26; i++) {
      let x = rnd(i) * W;
      let y = rnd(i + 40) * H;
      for (let k = 0; k < 9; k++) {
        r(Math.min(W - 1, Math.max(0, x)), Math.min(H - 1, y), 1, 1, "#efdfc3");
        x += 1;
        y += rnd(i * 9 + k) > 0.5 ? 1 : 0;
      }
    }
    for (const x of [-11, W + 1]) {
      r(x - 1, 0, 12, 3, "#f3e6cd");
      r(x - 1, 2, 12, 1, "#e0a53c");
      for (let k = 0; k < 10; k++) r(x + k, 3, 1, H - 7, ["#fffaf0", "#ead9bf", "#cfb48c", "#fffaf0", "#ead9bf"][k % 5]!);
      r(x - 1, H - 4, 12, 4, "#f3e6cd");
      r(x - 1, H - 4, 12, 1, "#e0a53c");
    }
    r(-14, H, W + 28, 4, "#fbf1dd");
    r(-14, H + 3, W + 28, 1, "#cfb48c");
    r(-15, H + 4, W + 30, 4, "#ead9bf");
    r(-15, H + 7, W + 30, 1, "#b9986f");
    r(-14, -9, W + 28, 9, "#f6ead2");
    r(-14, -9, W + 28, 1, "#ffffff");
    r(-14, -1, W + 28, 1, "#cfb48c");
    for (let x = -12; x < W + 12; x++)
      ["111110", "100010", "101110", "100000"].forEach((l, i) => l[(x + 12) % 6] === "1" && r(x, -7 + i, 1, 1, "#e0a53c"));
    const half = mid + 14;
    for (let y = 0; y < 24; y++) {
      const span = Math.round((half * (y + 1)) / 24);
      r(mid - span, -33 + y, span * 2, 1, y < 2 ? "#fffaf0" : "#f6ead2");
      const inner = Math.round((half * (y - 6)) / 24);
      if (y > 6 && y < 22 && inner > 0) r(mid - inner, -33 + y, inner * 2, 1, "#d9c09a");
      r(mid - span, -33 + y, 2, 1, "#e0a53c");
      r(mid + span - 2, -33 + y, 2, 1, "#e0a53c");
    }
    for (const x of [mid - 2, -13, W + 9]) r(x, x === mid - 2 ? -37 : -13, 4, 4, "#f2bd4e");
  }
  if (id === "dia") {
    const block = (x: number, y: number, w: number, h: number, n: number) => {
      r(x, y, w, h, n % 3 ? "#f29660" : "#ffab72");
      r(x, y, w, 1, "#ffcf9a");
      r(x, y + h - 1, w, 1, "#b8573f");
      r(x + w - 1, y, 1, h, "#b8573f");
    };
    r(-11, -10, W + 22, H + 18, "#b8573f");
    for (let y = -2, n = 0; y < H + 6; y += 9, n++) for (const x of [-11, W + 1]) block(x, y, 10, Math.min(9, H + 6 - y), n);
    for (let x = -11, n = 0; x < W + 11; x += 12, n++) block(x, -10, Math.min(12, W + 11 - x), 9, n + 1);
    block(-14, H + 4, W + 28, 7, 0);
    for (let x = -14, n = 0; x < W + 10; x += 14, n++) block(x, -19, Math.min(9, W + 14 - x), 9, n);
    r(-14, -12, W + 28, 3, "#ffab72");
    r(-14, -10, W + 28, 1, "#b8573f");
    block(mid - 9, -26, 18, 25, 0);
    r(mid - 6, -23, 12, 18, "#a5273f");
    r(mid - 6, -23, 12, 1, "#ffdf90");
    r(0, 0, W, H, "#fff1c3");
    for (let i = 0; i < 60; i++) r(rnd(i) * W, rnd(i + 90) * H, 2, 1, i % 2 ? "#fff8dd" : "#f3dca4");
    r(1, H - 3, W - 2, 1, "#f08a3c");
  }
  if (id === "eclipse") {
    for (let y = -4; y < H + 5; y++) {
      const a = Math.round(rnd(Math.floor(y / 4)) * 4 + rnd(y) * 1.2);
      const b = Math.round(rnd(Math.floor(y / 5) + 80) * 4 + rnd(y + 9) * 1.2);
      r(-6 + a, y, W + 12 - a - b, 1, "#24121a");
      r(-6 + a, y, 2, 1, "#6b3a3c");
      r(W + 4 - b, y, 2, 1, "#14070c");
    }
    for (let i = 0; i < 60; i++) r(rnd(i) * W, rnd(i + 90) * H, 2 + rnd(i + 5) * 4, 1, i % 2 ? "#2f1820" : "#1b0b12");
    for (let x = -4; x < W + 4; x++) {
      const d = Math.abs(x - mid) / mid;
      const up = Math.round(3 + d ** 3 * 22 + rnd(Math.floor(x / 3)) * 5);
      r(x, -up, 1, up, "#2f1820");
      r(x, -up, 1, 2, "#7d4038");
      const down = Math.round(rnd(Math.floor(x / 4) + 30) * 7);
      r(x, H + 4, 1, down, "#1b0b12");
    }
  }
  if (id === "porto") {
    const tones = ["#6b4a31", "#644529", "#704e35", "#5e402a"];
    for (let i = 0, y = 0; y < H; i++, y += 11) {
      const h = Math.min(11, H - y);
      const a = Math.round(rnd(i) * 4);
      const b = Math.round(rnd(i + 20) * 4);
      r(-4 + a, y, W + 8 - a - b, h, tones[i % 4]!);
      r(-4 + a, y, W + 8 - a - b, 1, "#8f6845");
      r(-4 + a, y + h - 1, W + 8 - a - b, 1, "#2e1c12");
      for (let k = 0; k < 5; k++) r(rnd(i * 7 + k) * (W - 14), y + 3 + (k % 3) * 2, 6 + rnd(k + i) * 8, 1, "#573a24");
    }
    for (const x of [3, W - 9]) {
      r(x, -3, 6, H + 6, "#3f5658");
      r(x, -3, 1, H + 6, "#7fa09d");
      r(x + 5, -3, 1, H + 6, "#223638");
      for (let y = 4; y < H; y += 22) {
        r(x + 2, y, 2, 2, "#c9d8cf");
        r(x + 3, y + 1, 1, 1, "#223638");
      }
    }
    for (let x = -3; x < W + 3; x++) {
      const m = rnd(Math.floor(x / 3) + 200);
      if (m > 0.62) r(x, H - 1, 1, Math.round(m * 7), x % 2 ? "#2f7a5c" : "#1f5a48");
    }
  }
  if (id === "tarde") {
    r(0, 0, W, H, "#f8dfae");
    for (let i = 0; i < 70; i++) r(rnd(i) * W, rnd(i + 90) * H, 2, 1, i % 2 ? "#fbe8c0" : "#f0d298");
    r(1, H - 4, W - 2, 1, "#e0703a");
    for (const x of [-10, W + 3]) {
      r(x, -6, 7, H + 14, "#8a4a26");
      r(x, -6, 2, H + 14, "#b8703a");
      r(x + 5, -6, 2, H + 14, "#5f2e1a");
      for (const y of [Math.round(H * 0.3), H - 8]) r(x - 1, y, 9, 4, "#e0a040");
    }
    r(-13, H + 4, W + 26, 5, "#8a4a26");
    r(-13, H + 4, W + 26, 1, "#b8703a");
    r(-14, -34, W + 28, 4, "#8a4a26");
    r(-14, -34, W + 28, 1, "#c98046");
  }
  if (id === "noite") {
    r(-5, -4, W + 10, H + 9, "#251b6b");
    r(-3, -2, W + 6, H + 5, "#eda84e");
    r(-2, -1, W + 4, H + 3, "#251b6b");
    for (let i = 0; i < 60; i++) r(rnd(i) * W, rnd(i + 90) * H, 3, 1, i % 2 ? "#2c2179" : "#1f165c");
    r(-5, H + 5, W + 10, 3, "#170f45");
    r(-9, -14, W + 18, 11, "#4034a0");
    r(-9, -14, W + 18, 1, "#7d70e0");
    r(-9, -5, W + 18, 1, "#eda84e");
    r(-9, -4, W + 18, 1, "#1f1659");
    const n = Math.max(5, Math.round((W + 18) / 17) | 1);
    const step = (W + 18) / n;
    for (let i = 0; i < n; i += 2) {
      const x = Math.round(-9 + i * step);
      r(x, -23, Math.ceil(step), 9, "#4034a0");
      r(x, -23, Math.ceil(step), 1, "#7d70e0");
      r(x, -23, 1, 9, "#7d70e0");
    }
    for (let i = 0; i < 9; i++) r(-6 + (i * (W + 10)) / 9, -11 + (i % 2) * 3, 5, 1, "#2f2580");
    r(mid - 8, -30, 16, 26, "#2b2178");
    r(mid - 8, -30, 16, 1, "#eda84e");
    r(mid - 8, -30, 1, 25, "#eda84e");
    r(mid + 7, -30, 1, 25, "#eda84e");
  }
}

function alive(id: Theme["id"], r: Put, W: number, H: number, t: number, wet: boolean) {
  const mid = Math.floor(W / 2);
  if (id === "dia") {
    const bob = Math.round(Math.sin(t * 2) * 0.6);
    for (const x of [-5, 0, 4]) r(mid + x - 1, -20 + bob, 2, 3, "#ffdf90");
    r(mid - 5, -17 + bob, 10, 4, "#ffb345");
    r(mid - 4, -13 + bob, 8, 5, "#ffb345");
    r(mid - 4, -13 + bob, 2, 5, "#ffdf90");
    for (const x of [-2, 1]) r(mid + x, Math.floor(t * 3) % 9 ? -13 + bob : -12 + bob, 1, Math.floor(t * 3) % 9 ? 2 : 1, "#391529");
    for (const side of [-1, 1]) {
      const px = side < 0 ? -10 : W + 9;
      r(px, -37, 1, 19, "#7a3b22");
      r(px, -38, 1, 1, "#ffdf90");
      for (let k = 1; k < 14; k++) {
        const y = -36 + Math.round(Math.sin(k * 0.5 - t * 5) * (k / 9));
        const tall = 9 - (k > 10 ? (k - 10) * 2 : 0);
        r(side < 0 ? px + k : px - k, y, 1, tall, k % 5 === 0 ? "#c23a4a" : "#a5273f");
        r(side < 0 ? px + k : px - k, y, 1, 1, "#ffb345");
      }
    }
  }
  if (id === "olimpo") {
    const turn = Math.floor(t * 2) % 2;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const long = (i + turn) % 2 ? 8 : 6;
      for (let k = 5; k < long; k++) r(Math.round(mid + Math.cos(a) * k), Math.round(-18 + Math.sin(a) * k), 1, 1, "#b0702a");
    }
    disc(r, mid, -18, 4, "#b0702a");
    disc(r, mid, -18, 3, "#f2bd4e");
    r(mid - 1, -20, 2, 1, "#fff0b0");
    for (const side of [-1, 1])
      for (let i = 0; i < 20; i++) {
        const a = i * 0.8;
        const x = (side < 0 ? -7 : W + 5) + Math.round(Math.sin(a) * 4 + Math.sin(t * 1.4 - i * 0.4) * 0.7);
        const y = side < 0 ? 4 + i * 3 : H - 6 - i * 2;
        if (y > H - 4 || y < 3) continue;
        r(x - 1, y - 1, 5, 4, "#1f3a1c");
        r(x, y, 3, 2, i % 3 ? "#4f8f35" : "#6db23f");
        r(x, y, 1, 1, "#93d053");
        if (i % 6 === 3) {
          r(x - 1, y - 1, 5, 5, "#7a2413");
          r(x, y, 3, 3, "#ff8a2b");
          r(x + 1, y + 1, 1, 1, "#ffe08a");
        }
      }
  }
  if (id === "eclipse") {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const f = 11 + Math.round(2 + Math.sin(t * 3 + i * 2.1) * 2);
      for (let k = 10; k < f; k++)
        r(Math.round(mid + Math.cos(a) * k), Math.round(-19 + Math.sin(a) * k), 1, 1, k > 12 ? "#ff6a24" : "#ffb347");
    }
    disc(r, mid, -19, 11, "#ff8a2e");
    disc(r, mid, -19, 10, "#ffe08a");
    disc(r, mid, -19, 9, "#0d0306");
    const fire = ["#8a2412", "#d8481c", "#ff8a34", "#ffd76a"];
    const crack = (seed: number, x: number, y: number, dx: number, dy: number, n: number) => {
      for (let k = 0; k < n; k++) {
        const heat = Math.sin(t * 2.4 - k * 0.35 + seed) * 1.5 + 1.8;
        r(Math.round(x), Math.round(y), 1, 1, fire[Math.max(0, Math.min(3, Math.round(heat)))]!);
        x += dx * (0.4 + rnd(seed + k) * 0.9);
        y += dy * (0.4 + rnd(seed + k + 50) * 0.9);
      }
    };
    crack(1, -3, 12, 0.5, 1, 26);
    crack(2, W + 2, 8, -0.4, 1, 22);
    crack(3, 2, H, 1, -0.35, 24);
    crack(4, W + 1, H - 14, -0.9, 0.6, 20);
    crack(5, mid - 9, -2, -1, 0.12, 24);
    crack(6, mid + 9, -2, 1, 0.12, 24);
    for (const [x, y, s, k] of [
      [-14, H * 0.22, 8, 0],
      [W + 6, H * 0.44, 8, 1.8],
      [-13, H * 0.72, 6, 3.1],
    ] as const) {
      const b = Math.round(y + Math.sin(t * 1.1 + k) * 2);
      r(x, b, s, s + 2, "#0d0306");
      r(x + 1, b + 1, s - 2, s, "#43201f");
      r(x + 1, b + 1, 1, s - 1, "#7d4038");
      r(x + 1, b + s, s - 2, 1, "#ff7a2e");
    }
    for (let i = 0; i < 14; i++) {
      const up = (rnd(i) + t * (0.12 + rnd(i + 8) * 0.14)) % 1;
      r(Math.round(rnd(i + 20) * W + Math.sin(t * 2 + i) * 3), Math.round(H + 8 - up * (H + 40)), 1, 1, up < 0.4 ? "#ffd76a" : "#ff7a2e");
    }
  }
  if (id === "porto") {
    for (const x of [6, W - 6]) {
      for (let y = -TOP; y < -2; y += 1) {
        const s = Math.round(Math.sin(t * 1.2 + y * 0.08) * 0.6 * (1 + y / TOP));
        r(x + s - 1, y, 3, 1, (y + 80) % 4 < 2 ? "#c9a468" : "#8a6838");
      }
    }
    const a0 = Math.sin(t * 0.5) * 0.7;
    const cy = -13;
    for (let i = 0; i < 8; i++) {
      const a = a0 + (i / 8) * Math.PI * 2;
      for (let k = 3; k < 17; k++) {
        const x = Math.round(mid + Math.cos(a) * k);
        const y = Math.round(cy + Math.sin(a) * k);
        r(x, y, 2, 2, k > 12 ? "#d9b06c" : "#9a6a3c");
      }
    }
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      r(Math.round(mid + Math.cos(a) * 11), Math.round(cy + Math.sin(a) * 11), 2, 2, i % 9 < 2 ? "#e0c070" : "#7d5534");
    }
    disc(r, mid, cy, 3, "#e0c070");
    disc(r, mid, cy, 1, "#5d3d25");
    const s = Math.sin(t * 1.5);
    const lx = W + 7 + Math.round(s * 1.5);
    r(W + 1, 6, 8, 2, "#223638");
    r(W + 8, 7, 1, 5, "#7fa09d");
    r(lx - 4, 12, 9, 13, "#120a07");
    r(lx - 3, 13, 7, 1, "#b3a177");
    r(lx - 3, 15, 7, 7, Math.sin(t * 9) + Math.sin(t * 13) > 0.6 ? "#ffcf5c" : "#ff9f2e");
    r(lx - 1, 17, 3, 4, "#fff3bd");
    r(lx - 3, 23, 7, 1, "#b3a177");
    if (wet)
      for (let i = 0; i < 12; i++) {
        const f = (rnd(i) + t * (0.5 + rnd(i + 5) * 0.4)) % 1;
        r(Math.round(rnd(i + 3) * W), Math.round(H + 3 + (f < 0.4 ? 0 : ((f - 0.4) / 0.6) ** 2 * 14)), 1, f < 0.4 ? 1 : 2, "#b8fff2");
      }
  }
  if (id === "tarde") {
    for (let x = -14; x < W + 14; x++) {
      const band = Math.floor((x + 14) / 9);
      const at = (x + 14) % 9;
      const sag = Math.sin(x * 0.09 - t * 2) * 0.9;
      const scallop = Math.round(3 * Math.sin(((at + 0.5) / 9) * Math.PI));
      const end = Math.round(-7 + scallop + sag);
      const [a, b, c] = band % 2 ? ["#fff6dc", "#f3dcae", "#d9b27a"] : ["#e8604a", "#b02a38", "#7d1d30"];
      r(x, -30, 1, end + 30, b!);
      r(x, -30, 1, 7, a!);
      r(x, end - 5, 1, 1, c!);
      r(x, end - 1, 1, 1, "#eda84e");
      r(x, end, 1, 1, "#3a0c1a");
      if (at === 8) r(x, -30, 1, end + 28, c!);
    }
    for (const x of [-7, W + 6]) {
      const y = Math.round(H * 0.3) - 1;
      const f = Math.floor(t * 9 + (x > 0 ? 2 : 0));
      const tall = 7 + (f % 3);
      r(x - 2, y - 1, 5, 2, "#5f2e1a");
      for (let k = 0; k < tall; k++) {
        const w = Math.max(1, Math.round((1 - k / tall) * 5 + rnd(f + k) - 0.5));
        const o = Math.round(Math.sin(f * 1.3 + k * 0.7) * 0.8);
        r(x - Math.floor(w / 2) + o, y - 2 - k, w, 1, k < 2 ? "#fff3bd" : k < 5 ? "#ffb52e" : "#f0602a");
      }
    }
  }
  if (id === "noite") {
    disc(r, mid, -18, 5, "#ffd98a");
    disc(r, mid + 2, -19, 4, "#2b2178");
    for (let i = 0; i < 30; i++) {
      const b = Math.sin(t * (1.2 + rnd(i)) + i * 2);
      if (b > 0.1) r(Math.round(2 + rnd(i + 4) * (W - 5)), Math.round(3 + rnd(i + 60) * (H - 8)), 1, 1, b > 0.75 ? "#fff0c9" : "#7466d6");
    }
    for (const [x, k] of [
      [-10, 0],
      [W + 9, 1.6],
    ] as const) {
      const s = Math.sin(t * 1.4 + k);
      const y0 = Math.round(H * 0.2);
      for (let y = -3; y < y0; y++) r(Math.round(x + s * ((y + 3) / y0) * 1.4), y, 1, 1, "#b56a30");
      const lx = Math.round(x + s * 1.4);
      r(lx - 3, y0, 7, 1, "#0e0830");
      r(lx - 4, y0 + 1, 9, 13, "#0e0830");
      r(lx - 3, y0 + 1, 7, 2, "#eda84e");
      r(lx - 3, y0 + 4, 7, 7, Math.sin(t * 7 + k) + Math.sin(t * 11) > 0.4 ? "#ffcf5c" : "#ffb03a");
      r(lx - 1, y0 + 6, 3, 4, "#fff3bd");
      r(lx - 3, y0 + 12, 7, 1, "#eda84e");
    }
  }
}

export function Shrine({ weather, children }: { weather: WeatherId; children: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion();
  const theme = THEMES[weather];
  const wet = !!theme.wet;

  useLayoutEffect(() => {
    const el = box.current!;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const base = document.createElement("canvas");
    let W = 0;
    let H = 0;
    const on = (c: CanvasRenderingContext2D): Put => {
      return (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(Math.round(x) + SIDE, Math.round(y) + TOP, Math.round(w), Math.round(h));
      };
    };
    const paint = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(base, 0, 0);
      alive(theme.id, on(ctx), W, H, calm ? 1 : now / 1000, wet);
    };
    const fit = () => {
      const px = window.innerWidth < 640 ? 3 : 4;
      W = Math.ceil(el.offsetWidth / px);
      H = Math.ceil(el.offsetHeight / px);
      const size = { width: W + SIDE * 2, height: H + TOP + FOOT };
      Object.assign(base, size);
      Object.assign(canvas, size);
      canvas.style.width = `${size.width * px}px`;
      canvas.style.height = `${size.height * px}px`;
      canvas.style.left = `${-SIDE * px}px`;
      canvas.style.top = `${-TOP * px}px`;
      const c = base.getContext("2d", { willReadFrequently: true })!;
      still(theme.id, on(c), W, H);
      const image = c.getImageData(0, 0, size.width, size.height);
      outline(image, ink[theme.id]);
      c.putImageData(image, 0, 0);
      paint(performance.now());
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      paint(now);
    };
    if (!calm) frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
    };
  }, [theme, wet, calm]);

  return (
    <motion.section
      ref={box}
      initial={calm ? false : { y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 260, damping: 18 }}
      className="relative w-full max-w-[420px]"
      style={{ color: "var(--panel-ink)" }}
    >
      <canvas ref={ref} aria-hidden className="pointer-events-none absolute max-w-none" style={{ imageRendering: "pixelated" }} />
      <div className="relative grid gap-6 px-6 py-8 sm:px-10 sm:py-10">{children}</div>
    </motion.section>
  );
}

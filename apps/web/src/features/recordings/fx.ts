import type { WeatherId } from "@connect/shared";
import { alpha, BAYER, disc, frac, rgb, rnd, TAU, type Put } from "../start/pixels";

export type Layer = "back" | "front";
type Fx = (r: Put, w: number, h: number, t: number, p: number, layer: Layer) => void;

const day: Fx = (r, w, h, t, p, layer) => {
  if (layer === "back") return;
  for (let i = 0; i < 26 * p; i++) {
    const f = frac(rnd(i) + t * (0.2 + rnd(i + 9) * 0.2));
    r(
      rnd(i + 30) * w + Math.sin(t * 3 + i) * 3,
      f * h * 1.1,
      i % 2 ? 2 : 1,
      Math.sin(t * 9 + i) > 0 ? 2 : 1,
      ["#ffd35c", "#d2343f", "#fff1c3", "#f0812c"][i % 4]!,
    );
  }
};

const eclipse: Fx = (r, w, h, t, p, layer) => {
  const n = layer === "back" ? 34 : 14;
  for (let i = 0; i < n; i++) {
    const s = i + (layer === "back" ? 0 : 60);
    const f = frac(rnd(s) + t * (0.12 + rnd(s + 4) * 0.2) * (0.7 + p));
    const x = rnd(s + 20) * w + Math.sin(t * 2 + s) * 4;
    r(x, h * (1.02 - f), layer === "back" ? 1 : 2, 1 + (i % 2), alpha(i % 3 ? "#ff7a2e" : "#ffe07a", (1 - f) * (0.6 + p * 0.4)));
  }
  if (layer === "back") return;
  const f = Math.floor(t * 11);
  for (let x = 0; x < w; x += 2) {
    const edge = Math.abs(x / w - 0.5) * 2;
    const tall = (rnd(f + x) * 6 + Math.sin(x * 0.4 + t * 6) * 2 + 2) * edge ** 1.4 * (0.8 + p * 1.6);
    for (let y = 0; y < tall; y += 2)
      r(x, h - 5 - y, 2, 2, alpha(y < tall * 0.35 ? "#ffd76a" : y < tall * 0.7 ? "#ff8a2a" : "#d2331a", 0.85 - y / (tall + 6)));
  }
};

const dusk: Fx = (r, w, h, t, p, layer) => {
  if (layer === "back") {
    for (const s of [-1, 1]) {
      const swing = Math.sin(t * 0.9 + s) * 0.18 * (0.4 + p);
      for (let y = 0; y < h; y += 1) {
        const x = w / 2 + s * w * 0.42 - s * y * (0.62 + swing);
        const half = 3 + y * 0.2;
        r(x - half, y, half * 2, 1, alpha("#ffe9a8", (0.16 + p * 0.2) * (1 - (y / h) * 0.4)));
      }
    }
    return;
  }
  for (let i = 0; i < 6; i++) {
    const f = frac(rnd(i + 4) + t * 0.2);
    const a = p * Math.sin(f * Math.PI);
    if (a < 0.1) continue;
    const x = w * (0.12 + rnd(i + 12) * 0.76) + Math.sin(t * 2 + i) * 3;
    const y = h * (0.8 - f * 0.8);
    r(x - 1, y - 1, 5, 5, alpha("#4a1024", a));
    r(x + 1, y - 9, 6, 11, alpha("#4a1024", a));
    r(x, y, 3, 3, alpha("#ffe58b", a));
    r(x + 2, y - 8, 1, 9, alpha("#ffe58b", a));
    r(x + 2, y - 8, 4, 2, alpha("#ffe58b", a));
  }
};

const night: Fx = (r, w, h, t, p, layer) => {
  if (layer === "back") {
    for (let i = 0; i < 30; i++)
      if (Math.sin(t * 2.4 + i * 2) > -0.3) r(rnd(i) * w, rnd(i + 50) * h * 0.6, 1, 1, i % 4 ? "#cfc0ff" : "#fff0c9");
    for (let i = 0; i < 3; i++) {
      const c = t * 0.45 + i * 0.33;
      const q = frac(c);
      const n = Math.floor(c) + i * 7;
      const x = w * (0.12 + rnd(n) * 0.76);
      const y = h * (0.1 + rnd(n + 3) * 0.28);
      const color = ["#ffd35c", "#ff7ab0", "#7ce4ff", "#c79bff"][n % 4]!;
      if (q < 0.25) r(x, h * 0.7 + (y - h * 0.7) * (q / 0.25), 1, 3, alpha("#fff3bd", 0.3 + p));
      else
        for (let j = 0; j < 14; j++)
          for (const m of [1, 0.5]) {
            const k = (q - 0.25) / 0.75;
            const d = (1 - (1 - k) ** 3) * 15 * m;
            const a = (j / 14) * TAU;
            r(x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 5, 1, 1, alpha(m === 1 ? color : "#fff3bd", (0.35 + p) * (1 - k)));
          }
    }
    return;
  }
  for (let i = 0; i < 8; i++) {
    const x = w / 2 + Math.sin(t * (0.4 + rnd(i) * 0.4) + i * 2) * w * 0.46;
    const y = h * (0.62 + 0.3 * Math.sin(t * 0.6 + i * 1.7));
    if (Math.sin(t * 4 + i * 3) < -0.2) continue;
    r(x - 1, y - 1, 3, 3, alpha("#ffe27a", 0.3 + p * 0.3));
    r(x, y, 1, 1, "#fff6b0");
  }
};

const olympus: Fx = (r, w, h, t, p, layer) => {
  if (layer === "back") return;
  const rise = 4 + p * 5;
  for (let i = 0; i < 15; i++) {
    const x = (i / 14) * w + Math.sin(t * 0.8 + i) * 2;
    const rad = rise * (0.7 + rnd(i) * 0.7) * (0.6 + Math.abs(x / w - 0.5) * 1.5);
    disc(r, x, h + 1, Math.round(rad + 1), "#d9c8ee");
    disc(r, x - 1, h + 2, Math.round(rad), "#ffffff");
  }
  for (let i = 0; i < 2; i++) {
    const f = frac(t * 0.16 + i / 2);
    if (p < 0.4) continue;
    const x = (i ? 1 - f : f) * (w + 20) - 10;
    const y = h * 0.24 + Math.sin(f * 7) * 6;
    const flap = Math.floor(t * 9 + i) % 3;
    r(x - 2, y, 5, 2, "#ffffff");
    r(x - 1, y + (flap === 0 ? -3 : flap === 1 ? -1 : 2), 3, 3, "#ffffff");
    r(x + (i ? -3 : 3), y, 1, 1, "#ff9a3c");
  }
};

const waves: Fx = (r, w, h, t, p, layer) => {
  if (layer === "back") {
    for (let i = 0; i < 34; i++) r(frac(rnd(i) - t * 0.08) * w, frac(rnd(i + 5) + t * (0.9 + rnd(i) * 0.5)) * h, 1, 4, "#aceeff55");
    return;
  }
  for (let x = 0; x < w; x += 2) {
    const top = 7 + p * 8 + Math.sin(x * 0.12 + t * 3) * 2.4 + Math.sin(x * 0.05 - t * 2) * 2;
    r(x, h - top, 2, top, "#0f7f9299");
    r(x, h - top * 0.5, 2, top, "#0a4f6b99");
    r(x, h - top, 2, 1, "#dcfffa");
    r(x, h - top + 1, 2, 1, "#8ff5e6");
  }
  const leap = frac(t * 0.3);
  if (p > 0.5 && leap < 0.5) {
    const k = leap / 0.5;
    const x = w * (0.14 + k * 0.25);
    const y = h - 14 - Math.sin(k * Math.PI) * h * 0.4;
    r(x - 4, y - 1, 7, 4, "#0a2c3c");
    r(x - 3, y, 5, 2, "#ff9d3c");
    r(x - 6, y + (k < 0.5 ? 1 : -2), 2, 3, "#ff7a2c");
  }
};

const storm: Fx = (r, w, h, t, p, layer) => {
  const beat = frac(t * 0.32);
  const flash = p > 0.3 && (beat < 0.035 || (beat > 0.06 && beat < 0.08));
  if (layer === "back") {
    if (flash) r(0, 0, w, h, "#cdf4ff");
    for (let i = 0; i < 60; i++) r(frac(rnd(i) - t * 0.25) * w, frac(rnd(i + 5) + t * (1.2 + rnd(i) * 0.6)) * h, 1, 5, "#aceeff66");
    if (p > 0.3 && beat < 0.1) {
      let x = w * (0.2 + rnd(Math.floor(t * 0.32)) * 0.6);
      for (let y = 0; y < h * 0.8; y += 2) {
        r(x - 1, y, 4, 2, "#7fe9ff88");
        r(x, y, 2, 2, "#ffffff");
        x += (rnd(y + Math.floor(t * 0.32)) - 0.5) * 6;
      }
    }
    return;
  }
  waves(r, w, h, t * 1.6, p * 0.6, "front");
};

export const FX: Record<WeatherId, Fx> = {
  dia: day,
  sol: eclipse,
  tarde: dusk,
  noite: night,
  nublado: olympus,
  chuva: waves,
  tempestade: storm,
};

export const LAMP: Record<WeatherId, { color: string; dusk: string; power: number; speed: number; shake: number }> = {
  dia: { color: "#ffc45a", dusk: "#4a1430", power: 0.7, speed: 1.6, shake: 0.2 },
  sol: { color: "#ff6a1e", dusk: "#1c0410", power: 1, speed: 6, shake: 0.9 },
  tarde: { color: "#ffb03e", dusk: "#4a1034", power: 0.9, speed: 3.4, shake: 0.5 },
  noite: { color: "#9a7cff", dusk: "#120a40", power: 0.95, speed: 1.4, shake: 0.15 },
  nublado: { color: "#fff0b4", dusk: "#4a5a9a", power: 0.75, speed: 1.2, shake: 0.1 },
  chuva: { color: "#3fe8d8", dusk: "#04222e", power: 0.95, speed: 2.2, shake: 0.3 },
  tempestade: { color: "#8fe6ff", dusk: "#050f1c", power: 1, speed: 9, shake: 1.2 },
};

export const FRAMES: Record<WeatherId, { ratio: number; spots: [number, number, number][] }> = {
  dia: {
    ratio: 2,
    spots: [
      [0.5, 0.63, 3],
      [0.197, 0.68, 3.4],
      [0.801, 0.68, 3.4],
    ],
  },
  sol: {
    ratio: 1.777,
    spots: [
      [0.499, 0.62, 2],
      [0.248, 0.7, 3],
      [0.75, 0.7, 3],
    ],
  },
  tarde: {
    ratio: 2,
    spots: [
      [0.5, 0.6, 2.3],
      [0.232, 0.68, 3.4],
      [0.767, 0.68, 3.4],
    ],
  },
  noite: {
    ratio: 2,
    spots: [
      [0.5, 0.58, 2.2],
      [0.195, 0.66, 3.4],
      [0.805, 0.66, 3.4],
    ],
  },
  nublado: {
    ratio: 1.777,
    spots: [
      [0.5, 0.54, 1.9],
      [0.22, 0.65, 2.9],
      [0.78, 0.65, 2.9],
    ],
  },
  chuva: {
    ratio: 1.777,
    spots: [
      [0.5, 0.57, 2],
      [0.24, 0.65, 2.9],
      [0.76, 0.65, 2.9],
    ],
  },
  tempestade: {
    ratio: 1.777,
    spots: [
      [0.5, 0.57, 2],
      [0.24, 0.65, 2.9],
      [0.76, 0.65, 2.9],
    ],
  },
};

const RAYS: Record<WeatherId, { near: string; far: string; power: number; n: number }> = {
  dia: { near: "#fff3b8", far: "#ff9f3f", power: 0.72, n: 11 },
  sol: { near: "#ffd36a", far: "#e0341a", power: 0.62, n: 13 },
  tarde: { near: "#ffe9a0", far: "#ff6a3a", power: 0.62, n: 10 },
  noite: { near: "#e2d4ff", far: "#6a4ae0", power: 0.55, n: 12 },
  nublado: { near: "#ffffff", far: "#ffd977", power: 0.7, n: 10 },
  chuva: { near: "#c8fff4", far: "#1f9fae", power: 0.42, n: 9 },
  tempestade: { near: "#f0fcff", far: "#3f8fd0", power: 0.45, n: 9 },
};

const STEPS = 6;

export interface Sun {
  image: ImageData;
  angle: Float32Array;
  far: Float32Array;
}

export function sunFor(w: number, h: number, at: number): Sun {
  const cx = w * at;
  const cy = h * 0.5;
  const reach = Math.max(h * 1.05, 70);
  const angle = new Float32Array(w * h);
  const far = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = x + 0.5 - cx;
      const dy = (y + 0.5 - cy) * 1.12;
      angle[y * w + x] = Math.atan2(dy, dx) / TAU + 0.5;
      far[y * w + x] = Math.hypot(dx, dy) / reach;
    }
  return { image: new ImageData(w, h), angle, far };
}

export function shine(ctx: CanvasRenderingContext2D, sun: Sun, weather: WeatherId, t: number, p: number) {
  const { near, far: edge, power, n } = RAYS[weather];
  const a = rgb(near);
  const b = rgb(edge);
  const { image, angle, far } = sun;
  const { width: w, data } = image;
  const pulse = 1 + Math.sin(t * 1.7) * 0.05 + p * 0.22;
  for (let i = 0; i < far.length; i++) {
    const d = far[i]! / pulse;
    const at = i * 4;
    if (d >= 1.25) {
      data[at + 3] = 0;
      continue;
    }
    const g = angle[i]!;
    const wide = Math.abs(frac(g * n + t * 0.055) - 0.5) * 2;
    const thin = Math.abs(frac(g * (n * 2 + 1) - t * 0.034) - 0.5) * 2;
    const ray = Math.max(0, Math.min(1, (0.5 - wide) * 3.4)) * 0.75 + Math.max(0, Math.min(1, (0.3 - thin) * 3)) * 0.4;
    const halo = Math.max(0, 1 - d / 0.52) ** 1.5;
    const fall = Math.max(0, 1 - d / 1.25) ** 1.35;
    const v = Math.min(1, (ray * fall + halo * 0.85) * power * (0.72 + p * 0.5));
    const x = i % w;
    const y = (i / w) | 0;
    const q = Math.min(STEPS, Math.floor(v * STEPS + BAYER[(y & 3) * 4 + (x & 3)]! * 0.9)) / STEPS;
    const mix = Math.min(1, d * 1.5);
    data[at] = a[0] + (b[0] - a[0]) * mix;
    data[at + 1] = a[1] + (b[1] - a[1]) * mix;
    data[at + 2] = a[2] + (b[2] - a[2]) * mix;
    data[at + 3] = q * 235;
  }
  ctx.putImageData(image, 0, 0);
}

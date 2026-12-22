import type { WeatherId } from "@connect/shared";
import { ease, rnd, type Put } from "./pixels";

const STEP = 6;
const COVER = 460;
const REVEAL = 620;

type Paint = (r: Put, w: number, h: number, k: number, away: boolean, t: number) => void;

const sand: Paint = (r, w, h, k, away, t) => {
  for (let y = 0; y < h; y += 2) {
    const edge = Math.round(k * (w + 40) - rnd(Math.floor(y / 4)) * 22 - Math.sin(y * 0.12 + t * 9) * 5);
    const [a, b] = away ? [edge, w] : [0, edge];
    if (b <= a) continue;
    r(a, y, b - a, 2, ["#f6c987", "#eeb873", "#f9d59a", "#e6a75f"][Math.floor(y / 6 + rnd(Math.floor(y / 2)) * 2) % 4]!);
    r(away ? a : b - 6, y, 6, 2, "#fff0c8");
    for (let i = 0; i < 3; i++) r(edge + (away ? -1 : 1) * rnd(y + i * 9) * 26, y, 2, 1, "#ffdf9c");
  }
};

const fire: Paint = (r, w, h, k, away, t) => {
  const f = Math.floor(t * 18);
  for (let x = 0; x < w; x += 3) {
    const lick = rnd(f + x) * 14 + Math.sin(x * 0.14 + t * 12) * 9;
    const at = k * (h + 50) + lick - 25;
    const tones = ["#ffe38a", "#ffad3a", "#f0601f", "#b3221a", "#4a0912"];
    if (away)
      tones.forEach((c, i) => {
        const y = h - at - 0 + i * -5;
        if (y > 0) r(x, 0, 3, y, c);
      });
    else
      tones.forEach((c, i) => {
        const y = h - at + i * 5;
        if (y < h) r(x, Math.max(0, y), 3, h - Math.max(0, y), c);
      });
  }
};

const curtain: Paint = (r, w, h, k, away, t) => {
  const reach = Math.ceil((w / 2 + 2) * (away ? 1 - k : k));
  for (let x = 0; x < reach; x += 2) {
    const c = ["#6e1230", "#931b38", "#bd2f42", "#d9484c", "#bd2f42", "#931b38"][Math.floor(x / 3 + Math.sin(t * 6) * 0.8 + 60) % 6]!;
    const hem = Math.round(Math.sin(x * 0.3 + t * 8) * 2 * (1 - k));
    for (const at of [x, w - x - 2]) {
      r(at, 0, 2, h, c);
      r(at, h - 9 + hem, 2, 3, "#ffcf62");
      r(at, h - 4 + hem, 2, 1, "#ffcf62");
      r(at, 0, 2, 7 + Math.abs(Math.sin(x * 0.12)) * 9, "#7d1530");
      r(at, 7 + Math.abs(Math.sin(x * 0.12)) * 9, 2, 2, "#ffcf62");
    }
  }
  if (reach > 2) for (const at of [reach - 2, w - reach]) r(at, 0, 2, h, "#ffcf62");
};

const moon: Paint = (r, w, h, k, away, t) => {
  const full = Math.hypot(w, h) / 2 + 4;
  const rad = full * (away ? k : 1 - k);
  for (let y = 0; y < h; y++) {
    const d = y + 0.5 - h / 2;
    const half = rad > Math.abs(d) ? Math.sqrt(rad * rad - d * d) : 0;
    const c = y < h * 0.35 ? "#170f45" : y < h * 0.7 ? "#1f1659" : "#291f73";
    r(0, y, w / 2 - half, 1, c);
    r(w / 2 + half, y, w / 2 - half + 1, 1, c);
    if (half) {
      r(w / 2 - half - 2, y, 2, 1, "#ffd98a");
      r(w / 2 + half, y, 2, 1, "#ffd98a");
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = rnd(i) * w;
    const y = rnd(i + 80) * h;
    if (Math.hypot(x - w / 2, y - h / 2) > rad + 4 && Math.sin(t * 9 + i) > -0.3) r(x, y, 1, 1, "#fff0c9");
  }
  if (rad < 26)
    for (let y = -16; y <= 16; y++)
      for (let x = -16; x <= 16; x++)
        if (x * x + y * y < 250 && (x - 7) ** 2 + (y + 4) ** 2 > 170 && Math.hypot(x, y) > rad) r(w / 2 + x, h / 2 + y, 1, 1, "#ffe7a6");
};

const clouds: Paint = (r, w, h, k, away, t) => {
  const puff = (cx: number, cy: number, rad: number, c: string) => {
    for (let y = -rad; y <= rad; y++) {
      const half = Math.sqrt(rad * rad - y * y);
      r(cx - half, cy + y, half * 2, 1, c);
    }
  };
  const q = away ? 1 - k : k;
  if (q > 0.93) r(0, 0, w, h, "#ffffff");
  for (const layer of [0, 1])
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1;
      const y = (Math.floor(i / 2) / 12) * h;
      const rad = Math.round((h / 7) * (0.8 + rnd(i) * 0.6));
      const from = s < 0 ? -rad * 2 : w + rad * 2;
      const to = w / 2 + s * (rnd(i + 5) * w * 0.42);
      const x = from + (to - from) * Math.min(1, q * 1.08) + Math.sin(t * 3 + i) * 2;
      puff(Math.round(x), Math.round(y), Math.round(rad * (0.4 + q)), layer ? "#ffffff" : i % 3 ? "#f3dcf2" : "#cfe6fb");
    }
};

const wave: Paint = (r, w, h, k, away, t) => {
  for (let x = 0; x < w; x += 2) {
    const swell = Math.sin(x * 0.05 + t * 7) * 10 + Math.sin(x * 0.13 - t * 5) * 4;
    const slope = (x / w - 0.5) * 50;
    const top = away ? k * (h + 60) - 30 + swell - slope : h + 30 - k * (h + 60) + swell + slope;
    const y = Math.max(0, Math.round(top));
    if (y >= h) continue;
    r(x, y, 2, h - y, "#0d6f84");
    r(x, y + 26, 2, h, "#0a5068");
    r(x, y + 64, 2, h, "#083b52");
    r(x, y, 2, 5, "#e6fffb");
    r(x, y + 5, 2, 3, "#7ff0e2");
    if (rnd(x) > 0.55) r(x, y + 12 + rnd(x + 4) * 30, 4, 1, "#7ff0e2");
    if (rnd(x + 40) > 0.7) r(x, y - 3 - rnd(x + Math.floor(t * 12)) * 12, 2, 2, "#e6fffb");
  }
};

const thunder: Paint = (r, w, h, k, away, t) => {
  const crack = (y: number) => w / 2 + (rnd(Math.floor(y / 9)) - 0.5) * w * 0.22 + ((y % 9) / 9 - 0.5) * 10;
  if (!away) {
    const blink = Math.floor(t * 26) % 2;
    if (k > 0.55 || (k > 0.12 && k < 0.24)) r(0, 0, w, h, k > 0.8 ? "#0a2030" : blink ? "#dffaff" : "#0a2030");
    for (let y = 0; y < h * Math.min(1, k * 1.8); y++) {
      r(crack(y) - 4, y, 9, 1, "#7fe9ff");
      r(crack(y) - 1, y, 4, 1, "#ffffff");
    }
    return;
  }
  const gap = k * (w / 2 + w * 0.2);
  for (let y = 0; y < h; y++) {
    const c = crack(y);
    r(0, y, c - gap, 1, "#0a2030");
    r(c + gap, y, w, 1, "#0a2030");
    r(c - gap - 3, y, 3, 1, "#7fe9ff");
    r(c + gap, y, 3, 1, "#7fe9ff");
  }
};

const LOOK: Record<WeatherId, Paint> = {
  dia: sand,
  sol: fire,
  tarde: curtain,
  noite: moon,
  nublado: clouds,
  chuva: wave,
  tempestade: thunder,
};

let busy = false;

export function wipe(to: WeatherId, swap: () => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return swap();
  if (busy) return;
  busy = true;
  const canvas = document.createElement("canvas");
  const w = (canvas.width = Math.ceil(innerWidth / STEP));
  const h = (canvas.height = Math.ceil(innerHeight / STEP));
  canvas.ariaHidden = "true";
  canvas.style.cssText = `position:fixed;inset:0;z-index:9990;width:${w * STEP}px;height:${h * STEP}px;image-rendering:pixelated`;
  document.body.append(canvas);
  const ctx = canvas.getContext("2d")!;
  const r: Put = (x, y, a, b, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b));
  };
  const began = performance.now();
  let turned = 0;
  requestAnimationFrame(function step(now) {
    const t = (now - began) / 1000;
    ctx.clearRect(0, 0, w, h);
    if (!turned) {
      const k = Math.max(0, Math.min(1, (now - began) / COVER));
      LOOK[to](r, w, h, ease(k), false, t);
      if (k >= 1) {
        swap();
        turned = now + 90;
      }
    } else {
      const k = Math.max(0, Math.min(1, (now - turned) / REVEAL));
      if (k >= 1) {
        busy = false;
        canvas.remove();
        return;
      }
      LOOK[to](r, w, h, ease(k), true, t);
    }
    requestAnimationFrame(step);
  });
}

import { outline } from "../features/start/cloth";
import { rnd, type Put } from "../features/start/pixels";

export type ArtName =
  | "sol"
  | "lua"
  | "eclipse"
  | "poente"
  | "nuvem"
  | "chuva"
  | "raio"
  | "fogo"
  | "ancora"
  | "calendario"
  | "claquete"
  | "balao"
  | "ampulheta"
  | "coroa"
  | "templo"
  | "lapis"
  | "certo"
  | "dado"
  | "tunica"
  | "capa"
  | "espada"
  | "escudo"
  | "porta"
  | "torre"
  | "seta"
  | "carta";

type Draw = (r: Put, t: number) => void;

const Y = { hi: "#fff3b0", light: "#ffdc62", face: "#f5b52e", shade: "#c9751d" };
const RED = { light: "#ff6a5e", face: "#d92f3d", shade: "#8e1c33" };
const PAPER = { light: "#fffdf2", face: "#f3e3c0", shade: "#c9a877" };

const disc = (r: Put, cx: number, cy: number, rad: number, c: string, keep: (x: number, y: number) => boolean = () => true) => {
  for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
    for (let x = Math.floor(cx - rad); x <= cx + rad; x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rad * rad && keep(x, y)) r(x, y, 1, 1, c);
};

const cloud = (r: Put, x: number, y: number, a = "#ffffff", b = "#c3d3ea") => {
  r(x + 1, y + 3, 11, 4, a);
  r(x + 3, y + 1, 5, 3, a);
  r(x + 7, y + 2, 4, 2, a);
  r(x, y + 4, 13, 2, a);
  r(x, y + 5, 13, 1, b);
  r(x + 1, y + 6, 11, 1, b);
};

const DRAW: Record<ArtName, Draw> = {
  sol(r, t) {
    const f = Math.floor(t * 5) % 2;
    for (const [x, y] of [
      [7, 1 - f],
      [7, 13 + f],
      [1 - f, 7],
      [13 + f, 7],
    ] as const)
      r(x, y, 2, 2, Y.face);
    for (const [x, y] of [
      [2 + f, 2 + f],
      [12 - f, 2 + f],
      [2 + f, 12 - f],
      [12 - f, 12 - f],
    ] as const)
      r(x, y, 2, 2, Y.shade);
    disc(r, 8, 8, 4.4, Y.face);
    disc(r, 7.5, 7.5, 3.3, Y.light);
    r(6, 5, 2, 1, Y.hi);
    r(5, 6, 1, 2, Y.hi);
  },
  lua(r, t) {
    const dx = 3 + Math.sin(t * 2.5) * 1.6;
    disc(r, 8, 8, 6.6, "#d9c79a", (x, y) => (x + 0.5 - 8 - dx) ** 2 + (y + 0.5 - 6.6) ** 2 > 24);
    disc(r, 7.3, 7.3, 5.9, "#fff5d6", (x, y) => (x + 0.5 - 8 - dx) ** 2 + (y + 0.5 - 6.6) ** 2 > 28);
    if (Math.sin(t * 5) >= 0) r(11, 5, 1, 1, "#fff5d6");
    if (Math.sin(t * 5) < 0) r(12, 9, 1, 1, "#fff5d6");
  },
  eclipse(r, t) {
    disc(r, 8, 8, 6.8, "#ff7a2e");
    disc(r, 8, 8, 5.9, "#ffd76a");
    const dx = t ? Math.sin(t * 1.8 + 0.5) * 5 : 1.8;
    disc(r, 8 + dx, 8, 5.4, "#1c0a1e", (x, y) => (x + 0.5 - 8) ** 2 + (y + 0.5 - 8) ** 2 < 46);
    disc(r, 9 + dx, 7, 2.2, "#4b1f55", (x, y) => (x + 0.5 - 8) ** 2 + (y + 0.5 - 8) ** 2 < 40);
  },
  poente(r, t) {
    const up = Math.round(Math.abs(Math.sin(t * 1.6)) * 2);
    const f = Math.floor(t * 5) % 2;
    disc(r, 8, 10 - up, 5, "#ff8a34", (_, y) => y < 11);
    disc(r, 8, 10 - up, 3.6, Y.light, (_, y) => y < 11);
    r(7, 2 - f, 2, 2, Y.face);
    r(1, 6, 2, 2, Y.face);
    r(13, 6, 2, 2, Y.face);
    r(1, 11, 14, 1, "#fff0c4");
    r(2 + f, 13, 5, 1, "#ff8a34");
    r(9 - f, 13, 5, 1, "#ff8a34");
  },
  nuvem(r, t) {
    const x = Math.round(Math.sin(t * 2));
    r(8 + x, 3, 6, 3, "#9fb2cf");
    cloud(r, 1 - x, 5);
  },
  chuva(r, t) {
    cloud(r, 1, 1, "#dbe7f6", "#8fa6c8");
    for (let i = 0; i < 3; i++) r(3 + i * 4, 10 + (Math.floor(t * 8 + i * 1.7) % 4), 1, 2, "#4fd0f0");
  },
  raio(r, t) {
    cloud(r, 1, 1, "#e8e6f7", "#9c98c4");
    const on = Math.floor(t * 7) % 5 !== 1;
    const [a, b] = on ? [Y.light, Y.face] : ["#ffffff", "#fff3b0"];
    r(8, 7, 3, 2, a);
    r(6, 9, 4, 1, a);
    r(7, 10, 2, 2, b);
    r(6, 12, 2, 2, b);
  },
  fogo(r, t) {
    const f = Math.floor(t * 10);
    const base = [4, 7, 8, 11, 13, 12, 9, 10, 7, 4];
    base.forEach((h, i) => {
      const j = t ? Math.round((rnd(f + i * 3) - 0.5) * 3) : 0;
      const top = Math.max(2, h + j);
      r(3 + i, 15 - top, 1, top, RED.face);
      if (i > 0 && i < 9) r(3 + i, 15 - Math.round(top * 0.68), 1, Math.round(top * 0.68), "#ff8a2b");
      if (i > 2 && i < 8) r(3 + i, 15 - Math.round(top * 0.42), 1, Math.round(top * 0.42), Y.light);
    });
  },
  ancora(r, t) {
    const at = (y: number) => Math.round(Math.sin(t * 3) * (y / 14) * 2);
    const b = "#49d3e6";
    const s = "#1f8fae";
    r(6 + at(1), 1, 4, 1, b);
    r(6 + at(2), 2, 1, 2, b);
    r(9 + at(2), 2, 1, 2, s);
    r(6 + at(4), 4, 4, 1, s);
    r(4 + at(6), 6, 8, 1, b);
    for (let y = 5; y < 14; y++) {
      r(7 + at(y), y, 1, 1, b);
      r(8 + at(y), y, 1, 1, s);
    }
    r(2 + at(9), 9, 2, 2, b);
    r(12 + at(9), 9, 2, 2, s);
    r(2 + at(11), 11, 2, 1, b);
    r(12 + at(11), 11, 2, 1, s);
    r(3 + at(12), 12, 4, 1, b);
    r(9 + at(12), 12, 4, 1, s);
    r(5 + at(13), 13, 6, 1, s);
  },
  calendario(r, t) {
    r(2, 3, 12, 11, PAPER.light);
    r(2, 13, 12, 1, PAPER.shade);
    r(2, 3, 12, 3, RED.face);
    r(2, 3, 12, 1, RED.light);
    r(4, 1, 2, 3, "#fff0c4");
    r(10, 1, 2, 3, "#fff0c4");
    const day = Math.floor(t * 5) % 6;
    for (let i = 0; i < 6; i++) r(4 + (i % 3) * 3, 8 + Math.floor(i / 3) * 3, 2, 2, i === (t ? day : 4) ? RED.face : "#d9c39c");
  },
  claquete(r, t) {
    const open = t ? Math.max(0, Math.round(Math.abs(Math.sin(t * 4)) * 4) - 1) : 1;
    r(2, 7, 12, 7, RED.face);
    r(2, 7, 12, 1, RED.light);
    r(2, 13, 12, 1, RED.shade);
    r(4, 10, 8, 1, "#fff0c4");
    r(4, 12, 5, 1, "#fff0c4");
    for (let x = 0; x < 12; x++) {
      const y = 4 - Math.round((x / 11) * open);
      r(2 + x, y, 1, 3, (x >> 1) % 2 ? RED.face : PAPER.light);
    }
  },
  balao(r, t) {
    r(2, 2, 12, 9, PAPER.light);
    r(1, 3, 14, 7, PAPER.light);
    r(2, 10, 12, 1, PAPER.shade);
    r(3, 11, 4, 2, PAPER.light);
    r(3, 13, 2, 1, PAPER.light);
    for (let i = 0; i < 3; i++) r(4 + i * 3, 6 - (t && Math.floor(t * 6) % 3 === i ? 1 : 0), 2, 2, "#2faa62");
  },
  ampulheta(r, t) {
    const k = t ? (t * 0.45) % 1 : 0.35;
    r(3, 1, 10, 2, Y.face);
    r(3, 1, 10, 1, Y.hi);
    r(3, 13, 10, 2, Y.face);
    r(3, 14, 10, 1, Y.shade);
    for (let y = 3; y < 13; y++) {
      const half = y < 8 ? Math.max(1, 4 - Math.max(0, y - 4)) : Math.max(1, 1 + Math.min(3, y - 8));
      r(8 - half, y, half * 2, 1, "#cfeaf2");
      const sand = y < 8 ? y - 3 >= k * 5 : 13 - y <= k * 5;
      if (sand) r(8 - half + (half > 1 ? 1 : 0), y, half * 2 - (half > 1 ? 2 : 0), 1, "#f0883a");
    }
    r(7 + (Math.floor(t * 10) % 2), 8, 1, 4, "#f0883a");
  },
  coroa(r, t) {
    const y = t ? -Math.round(Math.abs(Math.sin(t * 5)) * 2) : 0;
    r(2, 11 + y, 12, 3, Y.face);
    r(2, 13 + y, 12, 1, Y.shade);
    for (let i = 0; i < 6; i++) {
      r(2 + i * 0, 5 + i + y, i + 1, 1, Y.light);
      r(13 - i, 5 + i + y, i + 1, 1, Y.face);
      r(8 - Math.ceil(i / 2) - 1, 4 + i + y, 2 + Math.ceil(i / 2) * 2, 2, Y.light);
    }
    r(7, 2 + y, 2, 2, RED.face);
    r(1, 3 + y, 2, 2, RED.face);
    r(13, 3 + y, 2, 2, RED.face);
    r(7, 11 + y, 2, 2, RED.face);
    r(4, 12 + y, 1, 1, "#49d3e6");
    r(11, 12 + y, 1, 1, "#49d3e6");
  },
  templo(r, t) {
    const glow = t && Math.floor(t * 5) % 2;
    for (let i = 0; i < 5; i++) r(7 - i - (i > 0 ? 1 : 0), 1 + i, 2 + i * 2 + (i > 0 ? 2 : 0), 1, i < 2 ? "#fffdf2" : "#f3e3c0");
    r(7, 3, 2, 2, glow ? "#fff3b0" : Y.face);
    r(1, 6, 14, 1, Y.face);
    r(3, 7, 10, 6, glow ? "#ffdc62" : "#8fc7e8");
    for (const x of [2, 5, 9, 12]) {
      r(x, 7, 2, 6, "#fffdf2");
      r(x + 1, 7, 1, 6, "#c9a877");
    }
    r(1, 13, 14, 1, "#f3e3c0");
    r(0, 14, 16, 1, "#c9a877");
  },
  lapis(r, t) {
    const d = t ? Math.round(Math.sin(t * 9)) : 0;
    for (let i = 0; i < 8; i++) {
      r(5 + i + d, 9 - i, 3, 1, Y.light);
      r(6 + i + d, 10 - i, 2, 1, Y.shade);
    }
    r(12 + d, 1, 3, 2, RED.light);
    r(13 + d, 3, 1, 1, RED.face);
    r(3 + d, 11, 3, 1, "#f7dcb0");
    r(4 + d, 10, 3, 1, "#f7dcb0");
    r(2 + d, 12, 2, 2, "#2a0c1c");
    if (t) r(5, 14, Math.floor(t * 8) % 9, 1, "#fff6dc");
  },
  certo(r, t) {
    const y = t ? -Math.round(Math.abs(Math.sin(t * 6)) * 2) : 0;
    for (let i = 0; i < 4; i++) r(2 + i, 7 + i + y, 3, 3, "#6fe08a");
    for (let i = 0; i < 7; i++) r(5 + i, 10 - i + y, 3, 3, i > 3 ? "#a5f5b0" : "#6fe08a");
    r(5, 12 + y, 3, 1, "#2c9a55");
  },
  dado(r, t) {
    const f = t ? Math.floor(t * 9) % 3 : 2;
    const y = t ? -Math.round(Math.abs(Math.sin(t * 8)) * 2) : 0;
    r(2, 3 + y, 12, 11, PAPER.light);
    r(2, 13 + y, 12, 1, PAPER.shade);
    r(13, 3 + y, 1, 11, PAPER.shade);
    const pip = (a: number, b: number) => r(a, b + y, 2, 2, RED.face);
    if (f !== 1) pip(7, 7);
    if (f > 0) {
      pip(4, 4);
      pip(10, 10);
    }
    if (f === 2) {
      pip(10, 4);
      pip(4, 10);
    }
  },
  tunica(r, t) {
    const s = t ? Math.round(Math.sin(t * 5)) : 0;
    r(4, 2, 8, 12, "#fff6e0");
    r(1, 3, 4, 4, "#fff6e0");
    r(11, 3, 4, 4, "#e9d3ac");
    r(6, 2, 4, 2, "#e7ab6c");
    for (let i = 0; i < 7; i++) r(4 + i, 3 + i, 2, 2, RED.face);
    r(4, 9, 8, 1, Y.face);
    r(4 + s, 13, 8, 2, "#e9d3ac");
    r(4 + s, 14, 8, 1, Y.face);
  },
  capa(r, t) {
    for (let y = 0; y < 12; y++) {
      const s = t ? Math.round(Math.sin(t * 5 - y * 0.4) * (y / 8)) : 0;
      const half = 3 + Math.round(y * 0.32);
      r(8 - half + s, 3 + y, half * 2, 1, RED.face);
      r(8 - half + s, 3 + y, 2, 1, RED.light);
      r(8 + s, 3 + y, 1, 1, RED.shade);
      r(6 + half + s, 3 + y, 2, 1, RED.shade);
    }
    r(4, 1, 8, 3, "#fff6e0");
    r(7, 2, 2, 2, Y.face);
  },
  espada(r, t) {
    const d = t ? Math.round(Math.abs(Math.sin(t * 7)) * 2) - 1 : 0;
    for (let i = 0; i < 8; i++) {
      r(6 + i + d, 8 - i - d, 2, 2, i % 2 ? "#e9fbff" : "#bfe6f2");
      r(7 + i + d, 9 - i - d, 1, 1, "#6aa7bd");
    }
    for (let i = 0; i < 5; i++) r(3 + i + d, 7 + i - d, 2, 2, Y.face);
    r(3 + d, 11 - d, 2, 2, RED.face);
    r(1 + d, 13 - d, 2, 2, Y.light);
  },
  escudo(r, t) {
    const g = t ? Math.floor(t * 12) % 16 : -9;
    for (let y = 0; y < 13; y++) {
      const half = y < 7 ? 6 : Math.max(1, 6 - (y - 6));
      r(8 - half, 1 + y, half * 2, 1, Y.face);
      if (half > 1 && y > 0) {
        r(9 - half, 1 + y, half - 1, 1, y < 6 ? RED.face : PAPER.light);
        r(8, 1 + y, half - 1, 1, y < 6 ? PAPER.light : RED.shade);
      }
      const x = g + (12 - y) / 2 - 2;
      if (x > 8 - half && x < 7 + half) r(x, 1 + y, 1, 1, "#ffffff");
    }
  },
  porta(r, t) {
    const open = t ? Math.round((Math.sin(t * 4 - 1.5) * 0.5 + 0.5) * 6) : 0;
    r(3, 2, 10, 13, "#8d8794");
    r(2, 4, 12, 11, "#8d8794");
    r(2, 4, 1, 11, "#c4bfca");
    r(4, 4, 8, 11, open ? "#ffd76a" : "#6b3b1f");
    r(4, 4, 8 - open, 11, "#9a5a2c");
    for (let x = 4; x < 12 - open; x += 3) r(x, 4, 1, 11, "#c07a3e");
    r(4, 7, 8 - open, 1, "#4a2614");
    r(4, 12, 8 - open, 1, "#4a2614");
    r(10 - open, 9, 1, 2, Y.light);
  },
  torre(r, t) {
    const y = t && Math.floor(t * 6) % 4 === 0 ? 1 : 0;
    for (const x of [2, 7, 12]) r(x, 1 + y, 2, 3, Y.light);
    r(2, 3 + y, 12, 3, Y.face);
    r(2, 3 + y, 12, 1, Y.light);
    r(3, 6 + y, 10, 9 - y, Y.face);
    r(3, 6 + y, 2, 9 - y, Y.light);
    r(12, 6 + y, 1, 9 - y, Y.shade);
    const blink = t && Math.floor(t * 6) % 7 === 3;
    for (const x of [5, 10]) r(x, blink ? 9 + y : 8 + y, 1, blink ? 1 : 3, "#2a0c14");
    r(7, 11 + y, 2, 2, RED.shade);
  },
  seta(r, t) {
    const x = t ? Math.round(Math.sin(t * 7) * 1.5) : 0;
    r(2 + x, 6, 7, 4, Y.face);
    r(2 + x, 6, 7, 1, Y.hi);
    r(2 + x, 9, 7, 1, Y.shade);
    for (let i = 0; i < 5; i++) r(9 + i + x, 3 + i, 1, 10 - i * 2, i < 2 ? Y.light : Y.face);
  },
  carta(r, t) {
    const y = t ? Math.round(Math.sin(t * 5)) : 0;
    r(1, 4 + y, 14, 9, PAPER.light);
    r(1, 12 + y, 14, 1, PAPER.shade);
    for (let i = 0; i < 6; i++) {
      r(2 + i, 5 + i + y, 1, 1, PAPER.shade);
      r(13 - i, 5 + i + y, 1, 1, PAPER.shade);
    }
    r(6, 8 + y, 4, 3, RED.face);
    r(7, 7 + y, 2, 5, RED.face);
    r(7, 8 + y, 1, 1, RED.light);
  },
};

export function drawArt(ctx: CanvasRenderingContext2D, name: ArtName, t: number) {
  ctx.clearRect(0, 0, 16, 16);
  DRAW[name]((x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }, t);
  const image = ctx.getImageData(0, 0, 16, 16);
  outline(image, "#2a0c1c");
  ctx.putImageData(image, 0, 0);
}

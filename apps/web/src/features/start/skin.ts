import type { WeatherId } from "@connect/shared";
import { THEMES, type Theme } from "./cloth";

type Look = { ink: string; light: string; face: string; shade: string; edge: string; text: string };
type Kind = "plain" | "main" | "danger" | "option" | "gold" | "plate" | "field" | "paper";

interface Material {
  chrome: [string, string, string, string];
  looks: Record<Exclude<Kind, "danger" | "option">, Look>;
  panel: string;
  accent: string;
  wrong: string;
  sheen: string;
}

const look = (ink: string, light: string, face: string, shade: string, edge: string, text: string): Look => ({
  ink,
  light,
  face,
  shade,
  edge,
  text,
});

export const MATERIALS: Record<Theme["id"], Material> = {
  dia: {
    chrome: ["#2a0c14", "#431a26", "#5c2533", "#7a3444"],
    looks: {
      plain: look("#391529", "#fffbe6", "#fff1c3", "#c7905d", "#f08a3c", "#391529"),
      main: look("#391529", "#ffdf90", "#fba63c", "#b25928", "#fff1c3", "#391529"),
      gold: look("#391529", "#ffe9a0", "#ffc95a", "#bf7a2c", "#fff6d0", "#391529"),
      plate: look("#391529", "#fffbe6", "#fff1c3", "#c7905d", "#f08a3c", "#391529"),
      field: look("#391529", "#e0b97c", "#fff9e4", "#ffffff", "#f08a3c", "#391529"),
      paper: look("#391529", "#fffbe6", "#f6dcae", "#c7905d", "#f08a3c", "#3b1a12"),
    },
    panel: "#391529",
    accent: "#a8432a",
    wrong: "#b3262e",
    sheen: "rgb(255 255 230 / 0.6)",
  },
  olimpo: {
    chrome: ["#12293f", "#1d4260", "#2a5a7e", "#41789e"],
    looks: {
      plain: look("#4a2c22", "#ffffff", "#f8ecd6", "#cfb48c", "#e0a53c", "#5a2430"),
      main: look("#3a0f1b", "#c24a5d", "#8f2740", "#5f1629", "#f0bb52", "#fff4d8"),
      gold: look("#4a2c14", "#fff0b0", "#f2bd4e", "#b87926", "#fff0b0", "#4a2412"),
      plate: look("#4a2c22", "#ffffff", "#f8ecd6", "#cfb48c", "#e0a53c", "#5a2430"),
      field: look("#4a2c22", "#d9c29c", "#fffaf0", "#ffffff", "#e0a53c", "#4a2430"),
      paper: look("#4a2c22", "#fffaf0", "#f6dcae", "#cfb48c", "#e0a53c", "#3b1a12"),
    },
    panel: "#5a2430",
    accent: "#a34a1b",
    wrong: "#b3262e",
    sheen: "rgb(255 255 255 / 0.6)",
  },
  eclipse: {
    chrome: ["#14070b", "#271116", "#3c1b1f", "#6b2f2a"],
    looks: {
      plain: look("#0d0306", "#7d4038", "#43201f", "#260f12", "#ff7a2e", "#ffe0ae"),
      main: look("#1a0505", "#ffb04a", "#d8481c", "#7d1c10", "#ffd76a", "#fff3d2"),
      gold: look("#1a0505", "#ffe79a", "#f5a02f", "#a94c14", "#ffd76a", "#2b0d08"),
      plate: look("#0d0306", "#7d4038", "#371a1b", "#200c0f", "#ff7a2e", "#ffe0ae"),
      field: look("#0d0306", "#0f0507", "#1d0c10", "#43201f", "#ff7a2e", "#ffe0ae"),
      paper: look("#1a0505", "#ffe7bd", "#f6dcae", "#8a3a1e", "#ff7a2e", "#3b1a12"),
    },
    panel: "#ffe0ae",
    accent: "#ff9a4d",
    wrong: "#ff5b3d",
    sheen: "rgb(255 190 90 / 0.5)",
  },
  porto: {
    chrome: ["#071c22", "#0f3038", "#19454d", "#2c636a"],
    looks: {
      plain: look("#1a0f0b", "#c79a68", "#94683f", "#5d3d25", "#d9c690", "#fff1d2"),
      main: look("#04161b", "#6fd8cb", "#1f8580", "#0f4d52", "#d9c690", "#f0fff8"),
      gold: look("#241505", "#f5dd93", "#cf9d42", "#825a1f", "#f5dd93", "#241505"),
      plate: look("#1a0f0b", "#c79a68", "#7d5534", "#4d321f", "#d9c690", "#fff1d2"),
      field: look("#1a0f0b", "#2b1b13", "#3b271b", "#94683f", "#d9c690", "#fff1d2"),
      paper: look("#1a0f0b", "#fff0cb", "#f6dcae", "#7d5534", "#7d5534", "#3b1a12"),
    },
    panel: "#fff1d2",
    accent: "#9ff2df",
    wrong: "#ff8a70",
    sheen: "rgb(190 255 244 / 0.45)",
  },
  tarde: {
    chrome: ["#3a0f1c", "#571a2a", "#722638", "#93394a"],
    looks: {
      plain: look("#3a0c1a", "#fff6dc", "#f8dfae", "#d39a58", "#e0703a", "#4a1420"),
      main: look("#3a0c1a", "#e8604a", "#b02a38", "#701a2e", "#ffd98a", "#fff0cc"),
      gold: look("#3a0c1a", "#ffe79a", "#f6b43e", "#b86a26", "#ffe79a", "#3a0c1a"),
      plate: look("#3a0c1a", "#fff6dc", "#f8dfae", "#d39a58", "#e0703a", "#4a1420"),
      field: look("#3a0c1a", "#e3bd80", "#fff6df", "#ffffff", "#e0703a", "#3a0c1a"),
      paper: look("#3a0c1a", "#fff6dc", "#f6dcae", "#d39a58", "#e0703a", "#3b1a12"),
    },
    panel: "#4a1420",
    accent: "#a32a36",
    wrong: "#b3262e",
    sheen: "rgb(255 246 200 / 0.6)",
  },
  noite: {
    chrome: ["#120b38", "#211860", "#32277f", "#5245a8"],
    looks: {
      plain: look("#0e0830", "#6a5cd6", "#3a2f98", "#1f1762", "#eda84e", "#fff0c9"),
      main: look("#1b0a30", "#e08af0", "#9a3fc0", "#561f7c", "#ffd98a", "#fff4dc"),
      gold: look("#1b0f38", "#fff0b4", "#f3b648", "#a8662a", "#fff0b4", "#1f1240"),
      plate: look("#0e0830", "#5a4dc4", "#2b2178", "#181150", "#eda84e", "#fff0c9"),
      field: look("#0e0830", "#0e0830", "#170f45", "#3a2f98", "#eda84e", "#fff0c9"),
      paper: look("#0e0830", "#fff3d2", "#f6dcae", "#5d4bb0", "#eda84e", "#3b1a12"),
    },
    panel: "#fff0c9",
    accent: "#ffcf6e",
    wrong: "#ff8a9a",
    sheen: "rgb(225 210 255 / 0.45)",
  },
};

const DANGER = look("#2a0612", "#ff8d7c", "#d2343f", "#7d182a", "#ffc2a0", "#fff3e0");
const lookOf = (id: Theme["id"], kind: Kind): Look => {
  if (kind === "danger") return DANGER;
  const { chrome: c, looks } = MATERIALS[id];
  if (kind === "option") return look(looks.plate.ink, c[3], c[2], c[0], looks.plate.edge, "#ffefc6");
  return looks[kind];
};

const W = 26;
const SX = 7;
const SY = 7;
const ZOOM = 6;
const ROUND = [3, 1, 1];
const cache = new Map<string, HTMLCanvasElement>();
const urls = new Map<HTMLCanvasElement, string>();
const urlOf = (canvas: HTMLCanvasElement) => {
  let url = urls.get(canvas);
  if (!url) urls.set(canvas, (url = `url(${canvas.toDataURL()})`));
  return url;
};

function sheet(h: number) {
  const canvas = Object.assign(document.createElement("canvas"), { width: W * ZOOM, height: h * ZOOM });
  const ctx = canvas.getContext("2d")!;
  ctx.scale(ZOOM, ZOOM);
  const r = (x: number, y: number, w: number, height: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, height);
  };
  return { canvas, r };
}

function tile(id: Theme["id"], kind: Kind) {
  const key = `${id}-${kind}`;
  const known = cache.get(key);
  if (known) return known;
  const l = lookOf(id, kind);
  const H = 20;
  const { canvas, r } = sheet(H);
  const slab = (inset: number, bottom: number, c: string) => {
    const w = W - inset * 2;
    const h = H - inset - bottom;
    for (let y = 0; y < h; y++) {
      const cut = ROUND[Math.min(y, h - 1 - y)] ?? 0;
      r(inset + cut, inset + y, w - cut * 2, 1, c);
    }
  };
  const flat = kind === "field";
  const lip = flat ? 2 : 4;
  slab(0, 0, l.ink);
  slab(1, 1, flat ? l.face : l.shade);
  if (id === "eclipse") r(4, H - 2, W - 8, 1, l.edge);
  if (!flat) {
    slab(1, lip, l.light);
    if (id === "noite") slab(1, lip, l.edge);
    slab(2, lip, l.face);
    r(4, 1, W - 8, 1, id === "noite" ? l.edge : l.light);
  } else r(4, 1, W - 8, 2, l.light);
  if (id === "olimpo" && !flat) {
    slab(3, lip + 1, l.edge);
    slab(4, lip + 2, l.face);
  }
  if (id === "tarde" && !flat) r(3, H - lip - 1, W - 6, 1, l.edge);
  if (id === "porto" && !flat)
    for (const x of [4, W - 6])
      for (const y of [4, H - 7]) {
        r(x, y, 2, 2, l.shade);
        r(x, y, 1, 1, l.edge);
      }
  if (id === "eclipse" && !flat)
    for (const [x, y] of [
      [2, 5],
      [3, 4],
      [4, 4],
      [W - 3, H - 7],
      [W - 4, H - 6],
      [W - 5, H - 6],
    ] as const)
      r(x, y, 1, 1, l.edge);
  cache.set(key, canvas);
  return canvas;
}

function ribbon(id: Theme["id"]) {
  const key = `${id}-ribbon`;
  const known = cache.get(key);
  if (known) return known;
  const l = MATERIALS[id].looks.main;
  const H = 14;
  const { canvas, r } = sheet(H);
  const bite = (y: number) => Math.min(4, Math.round(Math.min(y, H - 1 - y) * 0.75));
  for (let y = 0; y < H; y++) r(bite(y), y, W - bite(y) * 2, 1, l.ink);
  for (let y = 1; y < H - 1; y++) {
    const c = y === 1 ? l.light : y === H - 2 ? l.shade : y === H - 3 ? l.edge : l.face;
    r(bite(y) + 1, y, W - (bite(y) + 1) * 2, 1, c);
  }
  for (const x of [6, W - 7]) r(x, 5, 1, 4, l.edge);
  cache.set(key, canvas);
  return canvas;
}

export type Skinned = Kind | "ribbon";

export function tileOf(kind: Skinned) {
  const id = document.documentElement.dataset.skin as Theme["id"];
  return kind === "ribbon" ? ribbon(id) : tile(id, kind);
}

const SLICE = `${SY * ZOOM} ${SX * ZOOM} fill`;

export function applySkin(weather: WeatherId) {
  const { id } = THEMES[weather];
  const m = MATERIALS[id];
  const root = document.documentElement;
  root.dataset.skin = id;
  for (const kind of [...Object.keys(m.looks), "danger", "option"] as Kind[]) {
    root.style.setProperty(`--${kind}-tile`, urlOf(tile(id, kind)));
    root.style.setProperty(`--${kind}-ink`, lookOf(id, kind).text);
  }
  m.chrome.forEach((c, i) => root.style.setProperty(`--sk${i + 1}`, c));
  root.style.setProperty("--plate-face", m.looks.plate.face);
  root.style.setProperty("--film", id === "olimpo" ? "#ffe08a" : m.looks.gold.face);
  root.style.setProperty("--frame", m.looks.plate.ink);
  root.style.setProperty("--ribbon-tile", urlOf(ribbon(id)));
  root.style.setProperty("--skin-slice", SLICE);
  root.style.setProperty("--panel-ink", m.panel);
  root.style.setProperty("--panel-accent", m.accent);
  root.style.setProperty("--panel-wrong", m.wrong);
  root.style.setProperty("--sheen", m.sheen);
}

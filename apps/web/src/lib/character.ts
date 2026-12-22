import type { Outfit, OutfitSlot, Piece } from "@connect/shared";

/** Lado do desenho, em pixels da arte. */
export const SIDE = 64;
const INK = "#1c0b10";
const RIM = "#fff6e6";

type Ramp = { light: string; base: string; shade: string; deep: string };
type Grid = (string | null)[];

const GOLD: Ramp = { light: "#ffe08a", base: "#f2b233", shade: "#c47a1c", deep: "#8a4a14" };
const STEEL: Ramp = { light: "#d9dde2", base: "#a3a8b3", shade: "#747986", deep: "#4c505e" };
const RED: Ramp = { light: "#dc3f3f", base: "#b5232d", shade: "#821827", deep: "#5a1020" };
const CLOTH: Ramp = { light: "#fffaf0", base: "#f6ead6", shade: "#d9bfa6", deep: "#b08d78" };
const WOOD: Ramp = { light: "#b9713c", base: "#8f4b26", shade: "#66311b", deep: "#472014" };
const LEAF: Ramp = { light: "#a6c94a", base: "#6c9a30", shade: "#41691f", deep: "#2a4717" };
const PURPLE: Ramp = { light: "#7f4db0", base: "#5c2f8c", shade: "#41206a", deep: "#2c144b" };
const BLUE: Ramp = { light: "#3f74cc", base: "#2a51a3", shade: "#1d3878", deep: "#132553" };
const STRAW: Ramp = { light: "#f7d27c", base: "#e0aa4e", shade: "#b57a31", deep: "#7e4f1f" };
const PAPER: Ramp = { light: "#fff3d4", base: "#f5d9a4", shade: "#d3a364", deep: "#99683a" };

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
  const [from, to] = [channels(a), channels(b)];
  return `#${from
    .map((v, i) =>
      Math.round(v + (to[i]! - v) * t)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
};
const rampOf = (hex: string): Ramp => ({
  light: mix(hex, "#fff0d0", 0.32),
  base: hex,
  shade: mix(hex, "#7a2438", 0.3),
  deep: mix(hex, "#4a1428", 0.55),
});

/** Uma camada do desenho: tinta, e depois contorno em volta do que foi pintado. */
class Layer {
  readonly px: Grid = Array<string | null>(SIDE * SIDE).fill(null);

  has = (x: number, y: number) => x >= 0 && y >= 0 && x < SIDE && y < SIDE && this.px[y * SIDE + x] !== null;

  dot(x: number, y: number, color: string) {
    const [px, py] = [Math.round(x), Math.round(y)];
    if (px >= 0 && py >= 0 && px < SIDE && py < SIDE) this.px[py * SIDE + px] = color;
    return this;
  }
  box(x0: number, y0: number, x1: number, y1: number, color: string) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.dot(x, y, color);
    return this;
  }
  /** Bloco com luz em cima e à esquerda e sombra embaixo e à direita. */
  slab(x0: number, y0: number, x1: number, y1: number, r: Ramp) {
    this.box(x0, y0, x1, y1, r.base).box(x1, y0, x1, y1, r.shade).box(x0, y1, x1, y1, r.shade);
    return this.box(x0, y0, x1 - 1, y0, r.light).box(x0, y0, x0, y1 - 1, r.light);
  }
  /** Elipse com luz em cima à esquerda e sombra embaixo à direita. */
  ball(cx: number, cy: number, rx: number, ry: number, r: Ramp, from = 0, to = SIDE) {
    for (let y = from; y < to; y++)
      for (let x = 0; x < SIDE; x++) {
        const [dx, dy] = [(x - cx) / rx, (y - cy) / ry];
        if (dx * dx + dy * dy > 1) continue;
        const tone = dx * 0.6 + dy * 0.8;
        this.dot(x, y, tone < -0.55 ? r.light : tone > 0.5 ? r.shade : r.base);
      }
    return this;
  }
  /** Coluna a coluna, de `top` até `end`: panos, golas e saias. */
  hang(x0: number, x1: number, top: (x: number) => number, end: (x: number) => number, color: (x: number, y: number) => string) {
    for (let x = x0; x <= x1; x++) for (let y = Math.round(top(x)); y <= Math.round(end(x)); y++) this.dot(x, y, color(x, y));
    return this;
  }
  /** Folha, pena, chama ou lâmina: amêndoa que sai de um ponto. `turn` em radianos a partir da vertical. */
  leaf(x: number, y: number, turn: number, long: number, wide: number, r: Ramp, vein = true) {
    const [ax, ay] = [Math.sin(turn), -Math.cos(turn)];
    for (let py = -long - 1; py <= long + 1; py++)
      for (let px = -long - 1; px <= long + 1; px++) {
        const along = (px * ax + py * ay) / long;
        const off = px * ay - py * ax;
        if (along < 0 || along > 1 || Math.abs(off) > wide * Math.sin(Math.PI * along ** 0.8) + 0.3) continue;
        this.dot(x + px, y + py, vein && Math.abs(off) < 0.5 && along < 0.75 ? r.shade : off * (turn > 0 ? 1 : -1) < 0 ? r.base : r.light);
      }
    return this;
  }
  /** Haste reta de grossura `wide`. */
  bar(x0: number, y0: number, x1: number, y1: number, wide: number, r: Ramp) {
    const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
    for (let i = 0; i <= steps; i++) {
      const [x, y] = [x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps];
      for (let w = 0; w < wide; w++)
        this.dot(steep ? x + w : x, steep ? y : y + w, w === 0 ? r.light : w === wide - 1 && wide > 2 ? r.shade : r.base);
    }
    return this;
  }
  /** Desenho em letras: cada letra uma cor, ponto é vazio. */
  art(x: number, y: number, rows: readonly string[], colors: Record<string, string>) {
    rows.forEach((row, dy) => [...row].forEach((c, dx) => colors[c] && this.dot(x + dx, y + dy, colors[c])));
    return this;
  }
  /** Repete do outro lado tudo que já foi pintado. */
  mirror() {
    for (let y = 0; y < SIDE; y++)
      for (let x = 0; x < SIDE / 2; x++) {
        const c = this.px[y * SIDE + x];
        if (c) this.px[y * SIDE + SIDE - 1 - x] = c;
      }
    return this;
  }
  onto(under: Grid, outline = true) {
    if (outline) this.edge((i) => (under[i] = INK));
    this.px.forEach((c, i) => c && (under[i] = c));
  }
  /** Cada vizinho vazio do que está pintado. */
  edge(each: (i: number) => void, corners = false) {
    for (let y = 0; y < SIDE; y++)
      for (let x = 0; x < SIDE; x++) {
        if (this.has(x, y)) continue;
        const near =
          this.has(x - 1, y) ||
          this.has(x + 1, y) ||
          this.has(x, y - 1) ||
          this.has(x, y + 1) ||
          (corners && (this.has(x - 1, y - 1) || this.has(x + 1, y - 1) || this.has(x - 1, y + 1) || this.has(x + 1, y + 1)));
        if (near) each(y * SIDE + x);
      }
  }
}

type Draw = (l: Layer) => void;

// Medidas do castelo, que toda peça respeita: ameias de y 14 a 25, olhos em y 32, boca até y 41,
// roupa a partir de y 43, pés até y 59, mãos em x 12 e x 51. O desenho é simétrico em volta de x 31,5.
const FLOOR = 54;

const feet =
  (c: Ramp): Draw =>
  (l) => {
    l.slab(19, 55, 28, 59, c)
      .box(19, 55, 21, 59, c.shade)
      .box(22, 55, 27, 56, c.light)
      .slab(35, 55, 44, 59, c)
      .box(35, 55, 36, 59, c.shade)
      .box(37, 55, 43, 56, c.light);
  };

const arms =
  (c: Ramp): Draw =>
  (l) => {
    l.ball(13.5, 46, 4.2, 5.6, c).ball(49.5, 46, 4.2, 5.6, c);
  };

const wall =
  (c: Ramp): Draw =>
  (l) => {
    l.box(17, 27, 46, FLOOR, c.base).box(17, 27, 19, FLOOR, c.shade).box(46, 29, 46, FLOOR, c.shade).box(17, FLOOR, 46, FLOOR, c.shade);
    l.box(17, 27, 46, 28, c.shade);
    for (let y = 29; y < FLOOR; y += 2) l.dot(20, y, c.shade);
    // Tijolos nos dois cantos de baixo.
    for (const [x0, y, x1] of [
      [17, 43, 23],
      [17, 47, 27],
      [17, 51, 25],
      [40, 43, 46],
      [36, 47, 46],
      [38, 51, 46],
    ] as const)
      l.box(x0, y, x1, y, c.shade);
    for (const [x, y] of [
      [22, 44],
      [19, 48],
      [26, 48],
      [23, 52],
      [41, 44],
      [37, 48],
      [44, 48],
      [40, 52],
    ] as const)
      l.box(x, y, x, y + 2, c.shade);
  };

const crown =
  (c: Ramp): Draw =>
  (l) => {
    l.box(14, 17, 49, 25, c.base).box(14, 24, 49, 25, c.shade).box(14, 15, 16, 25, c.shade).box(49, 15, 49, 25, c.shade);
    for (const [a, b] of [
      [14, 20],
      [24, 30],
      [33, 39],
      [43, 49],
    ] as const)
      l.box(a, 14, b, 17, c.base)
        .box(a + 1, 14, b - 1, 14, c.light)
        .box(a, 15, a, 17, c.shade);
    l.box(17, 18, 47, 18, c.light).box(20, 22, 23, 22, c.shade).box(41, 21, 45, 21, c.shade);
  };

const face: Draw = (l) => {
  l.box(25, 31, 27, 35, INK).box(36, 31, 38, 35, INK).dot(25, 31, "#5b3f45").dot(36, 31, "#5b3f45");
  l.box(28, 37, 35, 38, INK).box(29, 39, 34, 40, INK).box(30, 41, 33, 41, INK).box(30, 39, 33, 40, "#c4453f");
};

/* Pedaços que se repetem nas peças. */

/** Dois raminhos de louro bordados. */
const EMBLEM = ["..g.....g..", "g.g.....g.g", ".gg.....gg.", "g.g.....g.g", ".ggg...ggg.", "...gg.gg..."];
const emblem = (l: Layer, x: number, y: number, color = GOLD.base) => l.art(x - 1, y, EMBLEM, { g: color });

const brooch =
  (x: number, y: number, r = 2.6): Draw =>
  (l) => {
    l.ball(x, y, r, r, GOLD);
  };

/** Decote em U: alto nos ombros, baixo no meio. */
const neck = (x: number) => 42 + 3.6 * Math.sin((Math.PI * (x - 15)) / 33);

/** Pregas que descem do broche no ombro da direita. */
const folds = (r: Ramp) => (x: number, y: number) => {
  if (x > 43) return x === 45 ? r.shade : r.base;
  const fold = (Math.atan2(y - 38, 46 - x) * 13) % 4;
  return fold < 1 ? r.shade : fold < 2.4 ? r.light : r.base;
};

const toga = (r: Ramp): Draw[] => [
  (l) => l.hang(16, 47, neck, () => FLOOR + 1, folds(r)).box(16, FLOOR + 1, 47, FLOOR + 1, r.shade),
  brooch(43, 43),
];

const skirt = (l: Layer, top: number, r: Ramp) => {
  for (let x = 17; x <= 46; x++) l.box(x, top, x, FLOOR + 2, (x - 17) % 5 === 4 ? INK : (x - 17) % 5 === 0 ? r.light : r.base);
  for (let x = 17; x <= 46; x++) if ((x - 17) % 5 !== 4) l.dot(x, FLOOR + 2, GOLD.base);
};

const scarf =
  (r: Ramp): Draw =>
  (l) => {
    l.hang(
      14,
      49,
      (x) => neck(x) - 1,
      (x) => neck(x) + 3,
      (x, y) => (y - neck(x) < 0 ? r.light : (x + y) % 6 === 0 || y - neck(x) > 2 ? r.shade : r.base),
    );
  };

const mantle = (r: Ramp): Draw[] => [
  (l) => {
    l.hang(
      15,
      48,
      neck,
      () => FLOOR + 1,
      (x, y) => (x < 18 || x > 45 ? r.shade : y - neck(x) < 1.2 ? r.light : r.base),
    );
    l.box(16, FLOOR, 47, FLOOR, GOLD.base).box(18, 47, 18, FLOOR, GOLD.shade).box(45, 47, 45, FLOOR, GOLD.shade);
    emblem(l, 27, 47);
  },
  brooch(44, 43),
];

const cuirass = (r: Ramp, under: Ramp): Draw[] => [
  (l) => skirt(l, 50, under),
  (l) => {
    l.ball(15, 44, 4.6, 3.6, r).ball(48, 44, 4.6, 3.6, r);
  },
];

/* Cada peça é uma lista de camadas, da de trás pra da frente. */

const CLOTHES: Record<Piece<"clothes">, Draw[]> = {
  toga: toga(CLOTH),
  "toga-vermelha": toga(RED),
  "toga-roxa": [
    toga(CLOTH)[0]!,
    (l) => {
      l.hang(
        16,
        47,
        (x) => 52 - (x - 16) * 0.32,
        (x) => Math.min(FLOOR + 1, 57 - (x - 16) * 0.32),
        (x, y) => {
          const down = y - (52 - (x - 16) * 0.32);
          return down < 0.6 ? PURPLE.light : down > 4 ? GOLD.base : (x + y) % 7 === 0 ? PURPLE.shade : PURPLE.base;
        },
      );
    },
    brooch(43, 43),
  ],
  tunica: [
    (l) => {
      l.hang(
        15,
        48,
        neck,
        () => FLOOR + 1,
        (x, y) => (y - neck(x) < 1 ? RED.base : x < 18 || x > 45 ? CLOTH.shade : CLOTH.base),
      );
      l.box(15, 49, 48, 49, RED.base).box(15, FLOOR + 1, 48, FLOOR + 1, RED.base);
      for (let x = 16; x < 47; x += 6) l.art(x, 50, ["rrrrr.", "r...r.", "r.r.r.", "r.rrr."], { r: RED.base });
    },
  ],
  armadura: [
    ...cuirass(STEEL, RED),
    (l) => {
      l.hang(
        17,
        46,
        neck,
        () => 50,
        (x, y) => ((y - 43) % 3 === 2 ? STEEL.deep : x === 24 || x === 39 ? STEEL.shade : (y - 43) % 3 === 0 ? STEEL.light : STEEL.base),
      );
      l.box(31, 46, 32, 50, STEEL.deep);
      for (const x of [22, 41]) l.box(x, 46, x + 1, 47, GOLD.base);
    },
    (l) => l.box(17, 51, 46, 52, WOOD.base).slab(29, 50, 34, 53, GOLD),
    brooch(20, 43),
    brooch(43, 43),
  ],
  "armadura-ouro": [
    ...cuirass(RED, RED),
    (l) => {
      l.hang(
        18,
        45,
        (x) => neck(x) - 1,
        (x) => 53 - ((x - 31.5) / 9) ** 2,
        (x, y) => (y - neck(x) < 1 ? GOLD.light : y > 51 || x > 43 ? GOLD.shade : GOLD.base),
      );
      emblem(l, 27, 46, GOLD.deep);
    },
    brooch(20, 43),
  ],
  "manto-vermelho": mantle(RED),
  "manto-roxo": mantle(PURPLE),
  "manto-azul": mantle(BLUE),
  bolsa: [
    (l) =>
      l
        .hang(
          16,
          47,
          neck,
          () => FLOOR + 1,
          (x) => (x < 18 || x % 7 === 3 ? CLOTH.shade : CLOTH.base),
        )
        .box(16, FLOOR + 1, 47, FLOOR + 1, RED.base),
    (l) => l.bar(47, 42, 18, 53, 2, WOOD),
    (l) => l.bar(12, 39, 15, 49, 4, PAPER).bar(18, 38, 19, 49, 4, PAPER),
    (l) => l.slab(9, 47, 24, 57, WOOD).box(9, 51, 24, 51, WOOD.deep).slab(15, 50, 18, 53, GOLD),
  ],
};

/** Penacho em leque, tombado pra trás. */
const crest: Draw = (l) => {
  for (let y = 0; y < 26; y++)
    for (let x = 0; x < SIDE; x++) {
      const [dx, dy] = [x - 30, y - 25];
      const far = Math.hypot(dx, dy);
      const turn = Math.atan2(dx, -dy);
      if (far < 12 || far > 22 || turn < -1.45 || turn > 0.72) continue;
      const strip = (turn + 2) * 5.2;
      const at = strip - Math.floor(strip);
      l.dot(x, y, at < 0.22 ? RED.deep : at < 0.55 || far > 21 ? RED.light : RED.base);
    }
};

const helmet = (metal: Ramp, trim: Ramp): Draw[] => [
  crest,
  (l) => {
    l.slab(14, 28, 18, 39, metal).box(15, 40, 18, 41, metal.shade).slab(45, 28, 49, 39, metal).box(45, 40, 48, 41, metal.shade);
    l.box(18, 28, 18, 41, trim.base).box(45, 28, 45, 41, trim.base);
  },
  (l) => {
    l.ball(31.5, 27, 18, 14.5, metal, 0, 27);
    l.box(24, 15, 34, 15, metal.light).box(29, 13, 34, 25, trim.base).box(29, 13, 29, 25, trim.light).box(34, 14, 34, 25, trim.shade);
  },
  (l) => l.slab(12, 26, 51, 28, trim),
];

const wreath = (r: Ramp): Draw[] => [
  (l) => {
    for (const [x, y, turn, long] of [
      [23, 23, -1.0, 8],
      [22, 25, -1.9, 7],
      [18, 21, -0.5, 8],
      [18, 26, -2.2, 7],
      [14, 22, -0.9, 7],
      [15, 26, -1.6, 8],
    ] as const)
      l.leaf(x, y, turn, long, 2.1, r);
    l.mirror();
  },
];

const wing = (l: Layer, x: number, y: number, turns: readonly number[], long: number) =>
  turns.forEach((turn, i) => l.leaf(x, y + i * 2.4, turn, long - i * 1.6, 2.6, CLOTH));

const HEAD: Record<Piece<"head">, Draw[]> = {
  louros: wreath(LEAF),
  "louros-ouro": wreath(GOLD),
  legionario: helmet(STEEL, GOLD),
  centuriao: helmet(GOLD, GOLD),
  tiara: [
    (l) => l.slab(13, 20, 50, 23, GOLD).box(18, 21, 22, 21, GOLD.shade).box(41, 21, 45, 21, GOLD.shade),
    (l) => l.ball(31.5, 19.5, 4.4, 5, GOLD).ball(31.5, 19.5, 2.4, 3, RED),
  ],
  coroa: [
    (l) => {
      l.slab(13, 18, 50, 25, GOLD);
      for (const x of [13, 21, 38, 46]) l.slab(x, 12, x + 4, 18, GOLD).box(x + 1, 11, x + 3, 11, GOLD.light);
      l.slab(29, 9, 34, 18, GOLD).box(30, 7, 33, 8, GOLD.light);
      for (const x of [16, 23, 39, 46]) l.box(x, 21, x + 1, 22, RED.base);
      l.ball(31.5, 20.5, 2.6, 3, RED);
    },
  ],
  chapeu: [
    (l) => {
      l.ball(31.5, 26, 24.5, 5, STRAW);
      for (let x = 9; x < 54; x += 4) l.box(x, 27, x + 1, 27, STRAW.shade);
    },
    (l) => {
      l.ball(31.5, 24, 14.5, 13, STRAW, 0, 25);
      for (const y of [14, 17]) for (let x = 20 + (y % 2) * 2; x < 43; x += 4) if (l.has(x, y)) l.box(x, y, x + 1, y, STRAW.shade);
      l.box(17, 21, 46, 24, RED.base).box(17, 21, 46, 21, RED.light);
    },
  ],
  oculos: [
    (l) => {
      for (const x of [26, 37])
        l.ball(x, 33, 4.3, 4.3, { ...STEEL, light: "#ffffff", base: "#e8edf2", shade: "#c3ccd6" }).box(x - 1, 32, x + 1, 34, INK);
      l.box(31, 33, 32, 33, INK).box(18, 32, 20, 32, INK).box(42, 32, 45, 32, INK);
    },
  ],
  asas: [
    (l) => {
      wing(l, 15, 21, [-0.55, -0.95, -1.4, -1.9], 15);
      l.mirror();
    },
  ],
};

const back =
  (r: Ramp): Draw =>
  (l) => {
    l.hang(
      8,
      55,
      (x) => 42 + Math.max(0, Math.abs(x - 31.5) - 17) * 1.1,
      () => FLOOR + 2,
      (x) => (x % 5 === 0 ? r.deep : x % 5 === 1 ? r.base : r.shade),
    );
  };

/** Capa: a parte de trás vai antes do corpo, a gola por cima da roupa. */
const CAPE: Record<Piece<"cape">, { back: Draw[]; front: Draw[] }> = {
  vermelha: { back: [back(RED)], front: [scarf(RED), brooch(43, 45)] },
  roxa: { back: [back(PURPLE)], front: [scarf(PURPLE), brooch(43, 45)] },
  azul: { back: [back(BLUE)], front: [scarf(BLUE), brooch(20, 45)] },
  arminho: {
    back: [back(RED)],
    front: [
      (l) => {
        l.hang(
          8,
          26,
          (x) => 44 + Math.max(0, 15 - x) * 0.9,
          (x) => 57 - Math.max(0, x - 15) * 0.55,
          (x, y) => (y >= 56 - Math.max(0, x - 15) * 0.55 ? GOLD.base : x % 6 === 0 ? RED.shade : x % 6 === 1 ? RED.light : RED.base),
        ).mirror();
      },
      (l) => {
        l.hang(
          11,
          52,
          (x) => neck(x) - 1.5 + Math.max(0, Math.abs(x - 31.5) - 17),
          (x) => neck(x) + 4 + (x % 5 < 3 ? 1 : 0),
          (x, y) => (y - neck(x) > 3.6 ? CLOTH.shade : CLOTH.light),
        );
        for (const [x, y] of [
          [15, 45],
          [19, 47],
          [23, 45],
          [26, 48],
        ] as const)
          l.dot(x, y, WOOD.shade).dot(63 - x, y, WOOD.shade);
      },
      (l) => l.ball(31.5, 47, 3.4, 3.4, GOLD).ball(31.5, 47, 1.6, 1.6, RED),
    ],
  },
  asas: {
    back: [
      (l) => {
        wing(l, 15, 42, [-1.0, -1.45, -1.9, -2.4], 15);
        l.mirror();
      },
    ],
    front: [
      (l) =>
        l.hang(
          17,
          46,
          (x) => neck(x) - 1,
          (x) => neck(x) + 2,
          (x, y) => (y - neck(x) > 1 ? GOLD.shade : x % 4 === 0 ? GOLD.light : GOLD.base),
        ),
    ],
  },
};

/** Tudo na mão da esquerda de quem olha, que fica em x 12, y 47. */
const HAND: Record<Piece<"hand">, Draw[]> = {
  gladio: [
    (l) => l.leaf(11, 47, -0.42, 26, 3, STEEL).bar(9, 43, 3, 28, 3, STEEL),
    (l) => l.bar(4, 45, 15, 40, 2, GOLD),
    (l) => l.ball(14, 51, 2, 2, GOLD),
  ],
  lanca: [(l) => l.bar(10, 16, 10, 60, 3, WOOD), (l) => l.leaf(11, 17, 0, 15, 3.4, STEEL), (l) => l.slab(8, 16, 14, 18, GOLD)],
  estandarte: [
    (l) => l.bar(8, 10, 8, 60, 3, WOOD),
    (l) => {
      l.hang(
        2,
        16,
        () => 14,
        (x) => 31 - (Math.abs(x - 9) < 4 ? 0 : 3),
        (x, y) => (y > 30 - (Math.abs(x - 9) < 4 ? 0 : 3) ? GOLD.base : x === 2 ? RED.light : x === 16 ? RED.shade : RED.base),
      );
      emblem(l, 5, 18);
    },
    (l) => l.slab(1, 12, 17, 13, GOLD).ball(9, 9, 2, 2, GOLD),
  ],
  pergaminho: [
    (l) => {
      l.box(4, 34, 15, 50, PAPER.base).box(4, 34, 5, 50, PAPER.light).box(15, 34, 15, 50, PAPER.shade);
      for (const y of [38, 41, 44, 47]) l.box(7, y, y === 47 ? 10 : 12, y, PAPER.shade);
    },
    (l) => l.slab(2, 32, 17, 34, PAPER).slab(2, 50, 17, 52, PAPER).dot(3, 33, PAPER.deep).dot(3, 51, PAPER.deep),
  ],
  livro: [
    (l) => {
      l.box(4, 36, 17, 51, PAPER.light).slab(2, 34, 15, 50, RED).box(2, 34, 3, 50, RED.deep);
      l.box(5, 35, 14, 35, GOLD.base).box(5, 49, 14, 49, GOLD.base);
      emblem(l, 5, 39);
    },
  ],
  pena: [(l) => l.leaf(12, 48, -0.5, 25, 4, CLOTH).bar(12, 48, 14, 53, 1, WOOD)],
  lira: [
    (l) => {
      for (const x of [6, 9, 12]) l.box(x, 32, x, 46, CLOTH.base);
      l.box(2, 30, 3, 42, GOLD.base).box(2, 30, 2, 42, GOLD.light).box(15, 30, 16, 42, GOLD.base).box(16, 30, 16, 42, GOLD.shade);
      l.box(3, 42, 15, 48, GOLD.base).box(5, 49, 13, 50, GOLD.shade).box(3, 42, 15, 42, GOLD.light);
    },
    (l) => l.slab(2, 31, 16, 32, GOLD).ball(1.5, 28, 1.8, 1.8, GOLD).ball(16.5, 28, 1.8, 1.8, GOLD),
  ],
  corneta: [
    (l) => {
      // Um tubo que abre em sino na ponta.
      for (let i = 0; i <= 60; i++) {
        const [t, x, y] = [i / 60, 18 - i * 0.2, 53 - i * 0.28];
        const half = 1.3 + 5.4 * t ** 3;
        for (let w = -half; w <= half; w += 0.5)
          l.dot(x + w * 0.81, y - w * 0.58, w < -half / 3 ? GOLD.light : w > half / 2 ? GOLD.shade : GOLD.base);
      }
      for (let w = -4.6; w <= 4.6; w += 0.4) l.dot(6 + w * 0.81, 36 - w * 0.58, GOLD.deep).dot(6.6 + w * 0.7, 37 - w * 0.5, GOLD.deep);
    },
  ],
  ramo: [
    (l) => {
      for (const [y, long] of [
        [45, 8],
        [40, 8],
        [35, 7],
      ] as const)
        l.leaf(11, y, -0.95, long, 2.2, LEAF).leaf(11, y - 2, 0.8, long - 2, 2, LEAF);
      l.leaf(11, 32, 0, 8, 2.2, LEAF).bar(11, 32, 12, 50, 1, LEAF);
    },
  ],
  tocha: [
    (l) => l.bar(10, 34, 11, 54, 3, WOOD),
    (l) => {
      const fire = (a: string): Ramp => ({ light: a, base: a, shade: a, deep: a });
      l.leaf(11, 34, -0.1, 18, 5, fire("#e2432d"), false)
        .leaf(11, 34, 0.1, 13, 3.6, fire("#f78b2b"), false)
        .leaf(11, 34, 0, 8, 2.2, fire("#ffe07a"), false);
    },
    (l) => l.slab(7, 33, 15, 37, GOLD),
  ],
  calice: [
    (l) => {
      l.box(9, 41, 11, 46, GOLD.shade).slab(6, 47, 14, 48, GOLD);
      l.ball(10, 33, 7, 8.4, GOLD, 34).box(3, 33, 17, 34, GOLD.light).box(5, 34, 15, 34, "#7a1d3c");
    },
  ],
  coruja: [
    (l) => {
      const feather: Ramp = { light: "#c98b4e", base: "#9a5f32", shade: "#6e3f22", deep: "#4a2817" };
      l.ball(9.5, 42, 6.4, 9, feather).ball(9.5, 33, 6.8, 5.6, feather);
      l.box(3, 27, 4, 30, feather.base).box(15, 27, 16, 30, feather.base);
      l.ball(10, 43, 3.6, 6, CLOTH);
      for (const y of [40, 43, 46]) l.dot(9, y, feather.light).dot(11, y + 1, feather.light);
      for (const x of [6.5, 12.5]) l.ball(x, 33, 2.6, 2.6, CLOTH).box(Math.round(x), 33, Math.round(x), 34, INK);
      l.box(9, 35, 10, 36, GOLD.base);
    },
  ],
};

const SHIELD: Record<Piece<"shield">, Draw[]> = {
  parma: [
    (l) => {
      l.ball(50.5, 48, 9.8, 9.8, GOLD).ball(50.5, 48, 7.6, 7.6, RED);
      emblem(l, 46, 45);
    },
  ],
  scutum: [
    (l) => {
      l.slab(43, 36, 59, 58, GOLD).slab(45, 38, 57, 56, RED);
      emblem(l, 47, 44);
      l.box(49, 40, 53, 40, GOLD.base).box(49, 53, 53, 53, GOLD.base);
    },
  ],
  uvas: [
    (l) => l.leaf(51, 41, -0.6, 8, 2.4, LEAF).leaf(51, 41, 0.6, 8, 2.4, LEAF),
    (l) => {
      for (const [x, y] of [
        [45, 46],
        [50, 44],
        [55, 46],
        [47, 49],
        [53, 49],
      ] as const)
        l.ball(x, y, 3, 3, PURPLE).dot(x - 1, y - 1, "#b98be0");
    },
    (l) => {
      l.hang(
        43,
        59,
        () => 50,
        (x) => 58 - (Math.abs(x - 51) > 6 ? 2 : 0),
        (x, y) => ((x + (y >> 1) * 2) % 4 < 2 ? STRAW.base : STRAW.shade),
      ).box(42, 50, 60, 51, STRAW.light);
    },
  ],
};

/** Esses cobrem o topo do castelo: as ameias não aparecem por trás. */
const COVERS = new Set<string | undefined>(["legionario", "centuriao", "coroa", "chapeu"]);

const drawn = new Map<string, Grid>();

/** O castelinho montado, do fundo pra frente, com contorno escuro e a borda clara de adesivo. */
export function drawCharacter(outfit: Outfit, color: string): Grid {
  const key = `${color}:${(["head", "clothes", "cape", "hand", "shield"] satisfies OutfitSlot[]).map((s) => outfit[s])}`;
  const known = drawn.get(key);
  if (known) return known;
  const out = new Layer();
  const put = (draws: Draw[] = []) => {
    for (const draw of draws) {
      const l = new Layer();
      draw(l);
      l.onto(out.px);
    }
  };
  const c = rampOf(color);
  // Gravações antigas guardam peças que já saíram do guarda-roupa: a busca pode voltar vazia.
  const cape = outfit.cape && CAPE[outfit.cape];
  put(cape?.back);
  put([feet(c), arms(c), wall(c)]);
  if (!COVERS.has(outfit.head)) put([crown(c)]);
  put(outfit.clothes && CLOTHES[outfit.clothes]);
  put(cape?.front);
  const look = new Layer();
  face(look);
  look.onto(out.px, false);
  put(outfit.head && HEAD[outfit.head]);
  put(outfit.shield && SHIELD[outfit.shield]);
  const held = outfit.hand && HAND[outfit.hand];
  put(held);
  if (held) put([(l) => l.ball(12.5, 48, 3.4, 3.2, c)]);
  const rim: number[] = [];
  out.edge((i) => rim.push(i), true);
  for (const i of rim) out.px[i] = RIM;
  drawn.set(key, out.px);
  return out.px;
}

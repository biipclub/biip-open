import { glowAt } from "./pixel";
import { BAYER, layer, SAND, seeded, STONE, tinted, type Ctx, type Size } from "./scene";
import type { Rgb, Weather } from "./weather";

const GREEN = { leaf: [104, 112, 62], under: [66, 78, 54], trunk: [104, 56, 46], hill: [150, 92, 96] } satisfies Record<string, Rgb>;
const FLAG = { cloth: [232, 178, 74], pole: [59, 26, 18] } satisfies Record<string, Rgb>;

/** Alturas da fachada numa obra de 150: cada andar começa onde o de baixo termina. */
const TALL = 150;
const FLOORS = [
  { from: 0, to: 42, arch: 29 },
  { from: 42, to: 81, arch: 27 },
  { from: 81, to: 117, arch: 24 },
];
const ATTIC = 117;

/** O pedaço que ruiu, em degraus: a partir de onde (0 no centro, 1 na borda) e até que altura sobrou. */
const RUIN = [
  [0.36, 142],
  [0.39, 135],
  [0.42, 127],
  [0.46, ATTIC],
  [0.74, 108],
  [0.77, 97],
  [0.8, 90],
  [0.83, 81],
] as const;

/** Porta principal, em pixels da arte: tem que caber entre o botão e o chão. */
export const DOOR = { radius: 12, height: 32 };

/** O coliseu visto de fora, inteiro contra o céu, com a porta principal no meio. */
export function drawFacade(size: Size, weather: Weather) {
  const [canvas, ctx] = layer(size);
  const { w, floor } = size;
  const stone = tinted(STONE, weather.tint, weather.stone);
  const sand = tinted(SAND, weather.tint, weather.sand);
  const green = tinted(GREEN, weather.tint, weather.stone);
  const flag = tinted(FLAG, weather.tint, weather.stone);
  const random = seeded(19);
  const cx = Math.floor(w / 2);
  const tall = Math.min(190, Math.max(96, Math.round(floor * 0.77)));
  const unit = tall / TALL;
  // Em tela estreita ele passa das bordas, como quem está parado bem na frente.
  const radius = Math.round(Math.max(Math.min(182, w * 0.44), tall * 0.8));

  const span = (x: number, from: number, to: number, color: string) => {
    if (to <= from) return;
    ctx.fillStyle = color;
    ctx.fillRect(x, from, 1, to - from);
  };
  /** Uma linha do anel visto de baixo: o alto desce pras bordas, o pé sobe. */
  const ring = (x: number, up: number, r = radius) => {
    const near = Math.sqrt(Math.max(0, 1 - ((x - cx) / r) ** 2));
    return Math.round(floor - 6 * (1 - near) - up * unit * (0.86 + 0.14 * near));
  };

  drawLand(ctx, size, green, sand, cx, radius);

  // A parede de dentro, que aparece por trás de onde a de fora caiu.
  const back = Math.round(radius * 0.94);
  for (let x = cx; x <= cx + back; x++) {
    const top = ring(x, 125, back);
    span(x, top, floor - 6, stone.shade);
    span(x, top, top + 1, stone.mid);
    span(x, top + 3, top + 4, stone.dark);
  }
  for (let turn = 0.5; turn < 1.5; turn += 0.13) {
    const at = cx + Math.round(back * Math.sin(turn));
    const wide = Math.max(1, Math.round(5 * unit * Math.cos(turn)));
    drawArch(ctx, at, wide, Math.round(17 * unit), (x) => ring(x, 93, back), stone.dark);
  }

  const left = (x: number) => {
    const at = (x - cx) / radius;
    let up: number = TALL;
    for (const [from, height] of RUIN) if (at > from) up = height;
    return up;
  };
  const tones = [stone.deep, stone.mid, stone.face];
  /** A luz vem da direita: a parede escurece pra esquerda, com a passagem pontilhada. */
  const tone = (x: number, y: number) => {
    const at = (x - cx) / radius;
    const lit = at > 0.86 ? 1.4 : 0.6 + (at + 1) * 1.15;
    const dither = BAYER[(y % 4) * 4 + (x % 4)]! / 16;
    return tones[Math.max(0, Math.min(2, Math.floor(lit + (dither - 0.5) * 0.18)))]!;
  };

  for (let x = Math.max(0, cx - radius); x <= Math.min(w - 1, cx + radius); x++) {
    const top = ring(x, left(x));
    const foot = ring(x, 0);
    for (let y = top; y < foot; y++) {
      ctx.fillStyle = tone(x, y);
      ctx.fillRect(x, y, 1, 1);
    }
    span(x, top, top + 1, stone.light);
    for (const { to } of FLOORS) {
      if (to > left(x)) continue;
      const y = ring(x, to);
      span(x, y, y + 1, stone.light);
      span(x, y + 1, y + 3, stone.face);
      span(x, y + 3, y + 4, stone.shade);
    }
    if (left(x) === TALL) {
      span(x, top + 1, top + 3, stone.face);
      span(x, top + 3, top + 4, stone.shade);
      if (x % 4 === 0) span(x, top + 4, top + 6, stone.shade);
    }
    // Dois degraus no pé.
    span(x, foot - 4, foot - 3, stone.light);
    span(x, foot - 3, foot, stone.mid);
  }

  // Blocos gastos, só onde a parede ainda está de pé.
  for (let i = 0; i < radius * 0.9; i++) {
    const x = Math.round(cx + (random() * 2 - 1) * radius * 0.95);
    const up = random() * (left(x) - 8) + 5;
    ctx.fillStyle = random() > 0.45 ? stone.mid : stone.shade;
    ctx.fillRect(x, ring(x, up), 2 + Math.floor(random() * 5), 1);
  }

  // Os vãos seguem a curva: estreitam pras bordas e mostram a espessura da parede do lado de fora.
  const pace = (25 * unit) / radius;
  const count = Math.floor(1.45 / pace);
  for (let bay = -count - 1; bay <= count; bay++) {
    const turn = (bay + 0.5) * pace;
    const x = cx + Math.round(radius * Math.sin(turn));
    const wide = Math.cos(turn) > 0.45 ? 3 : 2;
    const up = Math.min(left(x), left(x + wide));
    const top = up === TALL ? TALL - 5 : up;
    for (let dx = 0; dx < wide; dx++) {
      const color = dx === wide - 1 ? stone.face : dx ? stone.mid : stone.shade;
      for (const { from, to } of FLOORS) if (to <= top) span(x + dx, ring(x, to) + 4, ring(x, from), color);
      if (top > ATTIC) span(x + dx, ring(x, top), ring(x, ATTIC), color);
    }
  }
  for (let bay = -count; bay <= count; bay++) {
    const turn = bay * pace;
    const at = cx + Math.round(radius * Math.sin(turn));
    const cos = Math.cos(turn);
    const wide = Math.max(1, Math.round(7.5 * unit * cos));
    const up = Math.min(left(at - wide), left(at + wide));
    for (const { from, to, arch } of FLOORS) {
      if (to > up || (!bay && !from)) continue;
      const foot = (x: number) => ring(x, from) - (from ? 0 : 4);
      const height = Math.round(arch * unit);
      drawArch(ctx, at, wide + 1, height + 1, foot, stone.light);
      drawArch(ctx, at, wide, height, foot, stone.dark);
      const thick = Math.round(3 * Math.abs(Math.sin(turn)));
      for (let k = 0; k < thick; k++) {
        const x = at + Math.sign(bay) * (wide - k);
        span(x, foot(x) - height + wide + 1, foot(x), stone.shade);
      }
      // Parapeito nos andares de cima.
      if (from) for (let x = at - wide; x <= at + wide; x++) span(x, foot(x) - 3, foot(x) - 2, stone.mid);
    }
    if (up === TALL && bay % 2) {
      const y = ring(at, 136);
      ctx.fillStyle = stone.dark;
      ctx.fillRect(at - Math.round(2 * cos), y, Math.max(2, Math.round(4 * cos)), Math.round(7 * unit));
    }
    // Bandeiras nos mastros que seguravam o toldo.
    if (up === TALL && bay % 3 === 0 && cos > 0.3) {
      const y = ring(at, TALL);
      ctx.fillStyle = flag.pole;
      ctx.fillRect(at, y - 13, 1, 13);
      ctx.fillStyle = flag.cloth;
      for (let k = 0; k < 5; k++) ctx.fillRect(at + 1, y - 13 + k, 8 - Math.abs(k - 2) * 2, 1);
    }
  }

  drawPath(ctx, size, sand, cx);

  // A porta principal: moldura clara, luz lá de dentro.
  const foot = () => floor;
  drawArch(ctx, cx, DOOR.radius + 5, DOOR.height + 5, foot, stone.shade);
  drawArch(ctx, cx, DOOR.radius + 4, DOOR.height + 4, foot, sand.frame);
  drawArch(ctx, cx, DOOR.radius + 1, DOOR.height + 1, foot, sand.rock);
  const wide = DOOR.radius * 2 + 1;
  for (let dx = -DOOR.radius; dx <= DOOR.radius; dx++)
    for (let y = curveOf(DOOR.radius, dx); y < DOOR.height; y++) {
      ctx.fillStyle = glowAt(dx + DOOR.radius, y, wide, DOOR.height);
      ctx.fillRect(cx + dx, floor - DOOR.height + y, 1, 1);
    }

  if (weather.effect === "dusk") {
    // O sol baixo bate no lado direito da pedra.
    const [mask, m] = layer(size);
    m.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = "color-dodge";
    for (let x = cx; x <= cx + radius && x < w; x++) {
      const from = Math.max(ring(x, left(x)), Math.round(floor - (x - cx - radius * 0.42) * 1.6));
      span(x, from, ring(x, 0), "rgb(66 50 12)");
    }
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
  return canvas;
}

const curveOf = (r: number, dx: number) => r - Math.round(Math.sqrt(r * r - dx * dx));

function drawArch(ctx: Ctx, at: number, r: number, height: number, foot: (x: number) => number, color: string) {
  ctx.fillStyle = color;
  for (let dx = -r; dx <= r; dx++) {
    const top = foot(at) - height + curveOf(r, dx);
    ctx.fillRect(at + dx, top, 1, foot(at + dx) - top);
  }
}

/** O que tem em volta: colinas no horizonte, pinheiros romanos e o chão de areia. */
function drawLand(
  ctx: Ctx,
  { w, h, floor }: Size,
  green: Record<keyof typeof GREEN, string>,
  sand: Record<keyof typeof SAND, string>,
  cx: number,
  radius: number,
) {
  const random = seeded(31);
  const horizon = floor - 9;
  for (let x = 0; x < w; x++) {
    const hill = 9 + Math.round(5 * Math.sin(x * 0.045 + 1) + 3 * Math.sin(x * 0.11));
    ctx.fillStyle = green.hill;
    ctx.fillRect(x, horizon - hill, 1, hill);
    ctx.fillStyle = sand.edge;
    ctx.fillRect(x, horizon, 1, 3);
    ctx.fillStyle = sand.light;
    ctx.fillRect(x, horizon + 3, 1, h - horizon - 3);
  }

  // Copa larga e chata em cima de um tronco comprido.
  const pine = (x: number, foot: number, tall: number, wide: number) => {
    ctx.fillStyle = green.trunk;
    ctx.fillRect(x - 1, foot - tall, 2, tall);
    ctx.fillRect(x - 4, foot - tall - 1, 1, 4);
    ctx.fillRect(x - 3, foot - tall + 2, 2, 2);
    for (let row = 0; row < 8; row++) {
      const reach = Math.round(wide * [0.45, 0.7, 0.85, 0.95, 1, 1, 0.8, 0.5][row]!);
      ctx.fillStyle = row < 4 ? green.leaf : green.under;
      ctx.fillRect(x - reach, foot - tall - 7 + row, reach * 2, 1);
      ctx.fillStyle = green.leaf;
      if (row >= 4) ctx.fillRect(x + Math.round(reach * 0.2), foot - tall - 7 + row, Math.round(reach * (0.7 - (row - 4) * 0.15)), 1);
    }
  };
  for (const [side, gap, tall, wide] of [
    [-1, 9, 34, 11],
    [1, 12, 42, 13],
    [-1, 34, 46, 14],
    [1, 38, 30, 11],
    [-1, 62, 32, 12],
    [1, 66, 44, 14],
  ] as const)
    pine(cx + side * (radius + gap), horizon + 4, tall, wide);

  ctx.fillStyle = sand.streak;
  for (let i = 0; i < w / 10; i++) {
    const x = Math.floor(random() * w);
    const y = floor + 3 + Math.floor(random() * (h - floor - 4));
    const length = 8 + Math.floor(random() * 14);
    ctx.fillRect(x, y, length, 1);
    ctx.fillRect(x + 3, y + 1, length - 5, 1);
  }
}

/** O caminho de pedra até a porta, abrindo na direção de quem olha. */
function drawPath(ctx: Ctx, { h, floor }: Size, sand: Record<keyof typeof SAND, string>, cx: number) {
  const reach = (y: number) => Math.round(DOOR.radius + 5 + (y - floor) * 0.8);
  for (let y = floor; y < h; y++) {
    ctx.fillStyle = sand.edge;
    ctx.fillRect(cx - reach(y), y, reach(y) * 2 + 1, 1);
  }
  let row = 0;
  for (let y = floor; y < h; row++) {
    const deep = 4 + row * 2;
    ctx.fillStyle = sand.rock;
    ctx.fillRect(cx - reach(y), y, reach(y) * 2 + 1, 1);
    for (let k = 0; k <= 4; k++) {
      const part = (k + (row % 2 ? 0.5 : 0)) / 4;
      if (part > 1) continue;
      for (let dy = 0; dy < deep && y + dy < h; dy++) ctx.fillRect(Math.round(cx + (part * 2 - 1) * reach(y + dy)), y + dy, 1, 1);
    }
    y += deep;
  }
}

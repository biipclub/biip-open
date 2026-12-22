import type { Rgb, Weather } from "./weather";

/** Tudo aqui é medido em pixels da arte, não da tela: o canvas é pequeno e o CSS amplia. */
export interface Size {
  w: number;
  h: number;
  /** Linha onde a parede encontra a areia. */
  floor: number;
}

export type Ctx = CanvasRenderingContext2D;

export const STONE = {
  light: [226, 84, 78],
  face: [187, 45, 70],
  mid: [146, 32, 60],
  deep: [122, 26, 53],
  shade: [98, 20, 46],
  dark: [67, 16, 34],
} satisfies Record<string, Rgb>;

export const SAND = {
  light: [255, 192, 131],
  streak: [240, 160, 108],
  edge: [236, 142, 104],
  frame: [242, 150, 96],
  rock: [214, 112, 84],
} satisfies Record<string, Rgb>;

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: Rgb, alpha = 1) => `rgb(${c.map(Math.round).join(" ")} / ${alpha})`;
export const tinted = <K extends string>(colors: Record<K, Rgb>, tint: Rgb, amount: number) =>
  Object.fromEntries(Object.entries<Rgb>(colors).map(([k, c]) => [k, css(mix(c, tint, amount))])) as Record<K, string>;

/** Sorteio com semente: a cena sai igual a cada desenho e não treme no resize. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

export function layer({ w, h }: Pick<Size, "w" | "h">): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext("2d")!];
}

/** Quantos pixels da tela cada pixel da arte ocupa. */
export const pixelFor = (width: number, height: number) => Math.max(2, Math.round(Math.min(height / 230, width / 130)));

/** Do chão até o meio da galeria escura, que é o fundo do título. */
const GALLERY_UP = 75;

/** Onde fica o chão pra galeria cair na linha `title`, sempre sobrando um pouco de areia. */
export const floorFor = (h: number, title: number) => Math.min(Math.round(title + GALLERY_UP), h - 24);

function drawDisc(ctx: Ctx, cx: number, cy: number, r: number) {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1);
  }
}

/** Céu em faixas pontilhadas, com o que é parado nele: raios de sol e lua. */
export function drawSky(size: Size, weather: Weather, moonAt = 0.5) {
  const [canvas, ctx] = layer(size);
  const { w, h, floor } = size;
  const end = floor - 90;
  const bands = 22;
  const stops = weather.sky.length - 1;
  const colorAt = (band: number) => {
    const t = (Math.min(band, bands) / bands) * stops;
    const i = Math.min(Math.floor(t), stops - 1);
    return css(mix(weather.sky[i]!, weather.sky[i + 1]!, t - i));
  };
  const colors = Array.from({ length: bands + 2 }, (_, i) => colorAt(i));
  for (let y = 0; y < h; y++) {
    const at = Math.min(y / end, 1) * bands;
    const band = Math.floor(at);
    ctx.fillStyle = colors[band]!;
    ctx.fillRect(0, y, w, 1);
    ctx.fillStyle = colors[band + 1]!;
    for (let x = 0; x < w; x++) if (BAYER[(y % 4) * 4 + (x % 4)]! / 16 < at - band) ctx.fillRect(x, y, 1, 1);
  }

  if (weather.effect === "rays") {
    ctx.fillStyle = "rgb(255 255 255 / 0.13)";
    for (const [from, width] of [
      [0.98, 16],
      [0.84, 26],
      [0.66, 9],
    ] as const)
      for (let y = 0; y < h; y++) ctx.fillRect(Math.round(w * from + 12 - y * 0.8), y, Math.round(width + y * 0.12), 1);
  }

  if (weather.effect === "stars") {
    const [moon, m] = layer({ w: 25, h: 25 });
    m.fillStyle = "#ffd9a0";
    drawDisc(m, 12, 12, 9);
    m.globalCompositeOperation = "destination-out";
    drawDisc(m, 16, 9, 8);
    ctx.drawImage(moon, Math.round(w * moonAt) - 12, Math.round(end * 0.3));
  }
  return canvas;
}

const riseOf = (w: number) => 57 * Math.min(1, Math.max(0.42, w / 400));

/** As duas portas do chão: distância do centro e a linha onde pisam. */
export function gatesOf({ w, floor }: Size) {
  const half = w / 2;
  const offset = Math.round(Math.min(143, half * 0.8));
  return { offset, ground: Math.round(floor + riseOf(w) * 0.2 * (offset / half) ** 2) + 1 };
}

/** O coliseu e a areia, com o céu vazado por trás. */
export function drawArena(size: Size, weather: Weather) {
  const [canvas, ctx] = layer(size);
  const { w, h, floor } = size;
  const stone = tinted(STONE, weather.tint, weather.stone);
  const sand = tinted(SAND, weather.tint, weather.sand);
  const cx = Math.floor(w / 2);
  const half = w / 2;
  const rise = riseOf(w);
  const random = seeded(7);

  /** Altura de uma linha do anel: `up` no centro, subindo pras bordas conforme `bend`. */
  const ring = (x: number, up: number, bend: number) => Math.round(floor - up - rise * bend * ((x - cx) / half) ** 2);
  const rail = (x: number) => ring(x, 105, 1);
  const cornice = (x: number) => ring(x, 97, 0.85);
  const gallery = (x: number) => ring(x, 60, 0.53);
  const terrace = (x: number) => ring(x, 30, 0.28);
  const base = (x: number) => ring(x, 0, -0.2);

  const span = (x: number, from: number, to: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, from, 1, to - from);
  };
  const both = (offset: number, draw: (x: number, side: 1 | -1) => void) => {
    draw(cx - offset, -1);
    draw(cx + offset, 1);
  };

  for (let x = 0; x < w; x++) {
    const far = Math.abs(x - cx) / half;
    const top = cornice(x);
    const mid = gallery(x);
    const low = terrace(x);
    const ground = base(x);

    span(x, rail(x), rail(x) + 2, stone.face);
    span(x, top - 3, top, stone.mid);
    span(x, top, top + 1, stone.light);
    span(x, top + 1, top + 5, stone.face);
    span(x, top + 5, top + 7, stone.mid);

    span(x, top + 7, mid, stone.dark);

    span(x, mid, mid + 1, stone.light);
    span(x, mid + 1, mid + 4, stone.face);
    span(x, mid + 4, mid + 6, stone.shade);
    span(x, mid + 6, mid + 10, stone.face);
    span(x, mid + 10, low, far > 0.6 ? stone.mid : stone.deep);

    span(x, low, low + 1, stone.light);
    span(x, low + 1, low + 6, stone.face);
    span(x, low + 6, low + 7, stone.shade);
    span(x, low + 7, low + 8, stone.light);
    span(x, low + 8, ground - 4, far > 0.72 ? stone.face : far > 0.5 ? stone.mid : stone.deep);
    span(x, ground - 4, ground - 3, stone.light);
    span(x, ground - 3, ground, far > 0.62 ? sand.frame : stone.mid);
    span(x, ground, h, sand.light);
  }

  // Pedras gastas na parede de baixo.
  for (let i = 0; i < w / 9; i++) {
    const x = Math.floor(random() * w);
    const y = terrace(x) + 10 + Math.floor(random() * 10);
    ctx.fillStyle = random() > 0.5 ? stone.mid : stone.shade;
    ctx.fillRect(x, y, 4 + Math.floor(random() * 9), 1 + Math.floor(random() * 2));
  }

  for (let offset = 13; offset < half + 6; offset += 27)
    both(offset, (x) => {
      const y = rail(x);
      ctx.fillStyle = stone.face;
      ctx.fillRect(x - 2, y - 3, 5, cornice(x) - y + 3);
      ctx.fillStyle = stone.light;
      ctx.fillRect(x - 3, y - 4, 7, 1);
      ctx.fillStyle = stone.mid;
      ctx.fillRect(x + 2, y - 3, 1, cornice(x) - y + 3);
    });

  // Colunas da galeria, com a fresta de céu do lado de dentro.
  for (let offset = Math.round(Math.min(99, half * 0.56)); offset < half + 6; offset += 37)
    both(offset, (x, side) => {
      const top = cornice(x) + 7;
      const bottom = gallery(x);
      ctx.fillStyle = stone.face;
      ctx.fillRect(x - 2, top, 5, bottom - top);
      ctx.fillRect(x - 4, top, 9, 2);
      ctx.fillStyle = stone.mid;
      ctx.fillRect(x + 2, top + 2, 1, bottom - top - 2);
      ctx.clearRect(side < 0 ? x + 3 : x - 5, bottom - 13, 3, 13);
    });

  const arch = (at: number, radius: number, height: number, bottom: (x: number) => number, color: string) => {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = at + dx;
      const curve = radius - Math.round(Math.sqrt(radius * radius - dx * dx));
      span(x, bottom(at) - height + curve, bottom(x), color);
    }
  };

  const archHeight = (x: number) => 16 + Math.round(6 * ((x - cx) / half) ** 2);
  for (let offset = 0; offset < half + 9; offset += 31)
    both(offset, (x) => {
      arch(x, 8, archHeight(x), terrace, stone.dark);
      if (offset) span(x + (x < cx ? 8 : -8), terrace(x) - archHeight(x) + 8, terrace(x), stone.shade);
    });

  // Os dois portões e, quando cabe, os nichos do lado de fora.
  both(gatesOf(size).offset, (x, side) => {
    const bottom = (at: number) => base(at) + 1;
    arch(x, 11, 28, bottom, sand.frame);
    arch(x, 8, 25, bottom, stone.dark);
    ctx.fillStyle = stone.mid;
    ctx.fillRect(side < 0 ? x + 6 : x - 8, bottom(x) - 19, 3, 19);
    const niche = x + side * 31;
    ctx.fillStyle = stone.shade;
    ctx.fillRect(niche - 4, base(niche) - 24, 8, 24);
    ctx.fillStyle = stone.dark;
    ctx.fillRect(niche - 4, base(niche) - 24, 6, 7);
  });

  // Areia: clara no meio, mais escura fora da roda, riscada pelo vento.
  const depth = h - floor;
  for (let y = floor; y < h; y++) {
    const t = (y - floor - depth * 0.42) / (depth * 0.62);
    const reach = Math.round(Math.sqrt(Math.max(0, 1 - t * t)) * half * 1.02 + (y % 3) * 2);
    ctx.fillStyle = sand.edge;
    for (let x = 0; x < w; x++) if (Math.abs(x - cx) > reach && y >= base(x)) ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = sand.streak;
  for (let i = 0; i < w / 14; i++) {
    const y = floor + 4 + Math.floor(random() * (depth - 6));
    const length = 8 + Math.floor(random() * 16);
    const x = Math.floor(cx + (random() - 0.5) * w * 0.86);
    if (y < Math.max(base(x), base(x + length)) + 4) continue;
    ctx.fillRect(x, y, length, 1);
    ctx.fillRect(x + 3, y + 1, length - 5, 1);
  }

  both(Math.round(Math.min(117, half * 0.78)), (x, side) => {
    const y = floor + Math.round(depth * (side < 0 ? 0.5 : 0.62));
    const r = side < 0 ? 8 : 10;
    for (let dx = -r; dx <= r; dx++) {
      const top = y - Math.round(Math.sqrt(r * r - dx * dx) * 0.65);
      span(x + dx, top, y, sand.rock);
      span(x + dx, top - 1, top, stone.shade);
      if (dx > 1) span(x + dx, top + 2, y, sand.edge);
    }
    ctx.fillStyle = sand.streak;
    ctx.fillRect(x - r - 3, y, r * 2 + 7, 1);
  });

  // No fim da tarde o sol bate só no lado direito: clareia a pedra e deixa os vãos escuros.
  if (weather.effect === "dusk") {
    const [mask, m] = layer(size);
    m.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = "color-dodge";
    for (let x = 0; x < w; x++) {
      const from = Math.round(floor - 90 + (w * 0.97 - x) / (half * 0.0052));
      if (from < base(x)) span(x, from, base(x), "rgb(66 50 12)");
    }
    ctx.globalCompositeOperation = "destination-in";
    ctx.drawImage(mask, 0, 0);
    ctx.globalCompositeOperation = "source-over";
  }
  return canvas;
}

/** A nuvem: `#` é o lado do sol, `+` o da sombra. */
const CLOUD = [
  ".........................#########.............................",
  ".........................#########.............................",
  "......................##############...........................",
  ".....................################..........................",
  "....................############++++++.........................",
  "...................#############++++++.........................",
  "..................############++++++++.........................",
  ".................############++++++++++........................",
  ".................################++++++........................",
  ".................##############++++++++...#####................",
  ".................############++++++++++########++..............",
  "...............############++++++++++++#########+..............",
  "...............############+++++++++++########++++.............",
  "......####+++++############+++++++++#########+++++.............",
  "......####++###############++++++++########++++++++............",
  "......###+++#########+++###++++++++#######+++++++++...+++......",
  "..++++##++++########+++++++++++++++++++++++++++++++++####......",
  "+#######++++++++++++++++++++++++++++++++++++++++++++++###+++++.",
  "++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++++.",
];

function drawCloud({ light, shade }: Weather["clouds"]) {
  const [art, ctx] = layer({ w: CLOUD[0]!.length, h: CLOUD.length });
  CLOUD.forEach((row, y) =>
    [...row].forEach((dot, x) => {
      if (dot === ".") return;
      ctx.fillStyle = dot === "#" ? light : shade;
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  return art;
}

/**
 * As nuvens do clima, uma camada entre o céu e o coliseu. São elementos soltos, e não parte do canvas,
 * pra deslizarem lisas: no canvas elas só andariam de pixel em pixel da arte. `still` deixa paradas.
 */
export function makeClouds({ w, h, floor }: Size, px: number, weather: Weather, still: boolean) {
  const sheet = document.createElement("div");
  sheet.style.cssText = `position:absolute;inset:0;overflow:hidden;height:${h * px}px`;
  const random = seeded(41);
  const { gap, wind } = weather.clouds;
  const count = Math.max(2, Math.round(w / gap));
  const sky = Math.max(12, floor - 118);
  for (let i = 0; i < count; i++) {
    const art = drawCloud(weather.clouds);
    // As de longe são menores e mais lentas.
    const scale = i % 2 ? 1 : 0.75;
    const width = art.width * scale;
    const y = Math.round(3 + ((i * 0.38) % 1) * sky + random() * 4);
    const from = (i * 0.618 + 0.12) % 1;
    art.style.cssText = `position:absolute;left:0;top:${y * px}px;width:${width * px}px;height:${art.height * scale * px}px;max-width:none;image-rendering:pixelated;will-change:transform`;
    sheet.append(art);
    const duration = ((w + width) / (wind * scale)) * 1000;
    const drift = art.animate([{ transform: `translateX(${-width * px}px)` }, { transform: `translateX(${w * px}px)` }], {
      duration,
      iterations: Infinity,
    });
    drift.currentTime = from * duration + (still ? 0 : performance.now());
    if (still) drift.pause();
  }
  return sheet;
}

/** O que se mexe atrás do coliseu: estrelas, nuvens e o raio. `t` em segundos. */
export function drawBehind(ctx: Ctx, { w, floor }: Size, weather: Weather, t: number) {
  const end = floor - 90;

  if (weather.effect === "stars") {
    const random = seeded(23);
    for (let i = 0; i < (w * end) / 520; i++) {
      const x = Math.floor(random() * w);
      const y = Math.floor(random() * end);
      const glow = 0.45 + 0.4 * Math.sin(t * (0.6 + random()) + i * 2);
      ctx.fillStyle = `rgb(255 226 200 / ${glow.toFixed(2)})`;
      ctx.fillRect(x, y, 1, 1);
      if (i % 12 === 0) {
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      }
    }
  }

  const strike = strikeAt(weather, t);
  if (strike) {
    const random = seeded(strike.seed);
    let x = Math.round(w * (0.12 + random() * 0.76));
    const length = Math.round(end * (0.7 + random() * 0.3));
    for (let y = 0; y < length; y++) {
      const step = random() > 0.6 ? Math.round((random() - 0.55) * 6) : 0;
      ctx.fillStyle = "rgb(168 110 230 / 0.5)";
      ctx.fillRect(Math.min(x, x + step) - 1, y, Math.abs(step) + 4, 1);
      ctx.fillStyle = "#f0dcff";
      ctx.fillRect(Math.min(x, x + step), y, Math.abs(step) + 2, 1);
      x += step;
    }
  }
}

const STRIKE_EVERY = 5;

/** Um raio a cada poucos segundos, aceso por um instante. */
function strikeAt(weather: Weather, t: number) {
  if (weather.effect !== "storm") return null;
  const turn = Math.floor(t / STRIKE_EVERY);
  const age = t - turn * STRIKE_EVERY - 0.8;
  return age >= 0 && age < 0.4 ? { seed: 97 + turn * 131, age } : null;
}

/** O que cai na frente de tudo: chuva, respingo na areia e o clarão do raio. */
export function drawFront(ctx: Ctx, { w, h, floor }: Size, weather: Weather, t: number) {
  const storm = weather.effect === "storm";
  if (weather.effect !== "rain" && !storm) return;
  const random = seeded(59);

  for (let i = 0; i < (w * h) / (storm ? 520 : 680); i++) {
    const speed = 110 + random() * 60;
    const length = 5 + Math.floor(random() * 5);
    const fall = (random() * (h + 20) + t * speed) % (h + 20);
    const start = random() * (w + h * 0.4);
    ctx.fillStyle = `rgb(176 180 236 / ${(0.25 + random() * 0.3).toFixed(2)})`;
    for (let k = 0; k < length; k++) {
      const y = Math.floor(fall) - 10 + k;
      ctx.fillRect(Math.floor(start - y * 0.4), y, 1, 1);
    }
  }

  ctx.fillStyle = "rgb(214 216 250 / 0.6)";
  for (let i = 0; i < w / 9; i++) {
    const clock = t * 2.4 + random() * 9;
    const spot = seeded(Math.floor(clock) * 71 + i * 997 + 1);
    spot();
    const x = Math.floor(spot() * w);
    const y = floor + 6 + Math.floor(spot() * (h - floor - 8));
    const phase = clock % 1;
    if (phase < 0.2) ctx.fillRect(x, y, 2, 1);
    else if (phase < 0.4) {
      ctx.fillRect(x - 2, y - 1, 1, 1);
      ctx.fillRect(x + 3, y - 1, 1, 1);
    }
  }

  const strike = strikeAt(weather, t);
  if (strike) {
    ctx.fillStyle = `rgb(206 170 255 / ${(0.16 * (1 - strike.age / 0.4)).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

/** Apaga o desenho em pontilhado, de inteiro (0) a nada (1): é a troca de clima. */
export function dissolve(ctx: Ctx, { w, h }: Size, progress: number) {
  const [tile, t] = layer({ w: 4, h: 4 });
  BAYER.forEach((v, i) => {
    if (v / 16 < progress) t.fillRect(i % 4, Math.floor(i / 4), 1, 1);
  });
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = ctx.createPattern(tile, "repeat")!;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "source-over";
}

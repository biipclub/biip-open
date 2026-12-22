import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { layer, pixelFor } from "./scene";

const INK = "#2a0c14";
const CLOTH = { light: "#c23c3e", face: "#a02a36", body: "#7a1d2c", fold: "#64172a", deep: "#54121f" };
export const GOLD = { light: "#ffd98a", face: "#eda84e", shade: "#b56a30" };

/** Abas laterais, em pixels da arte: o máximo que abrem pra fora do corpo e o quanto passam dele pra baixo. */
const TAIL = 24;
const DROP = 15;
/** Folga em volta do pano pra ele balançar sem ser cortado. */
const SPARE = 5;
const FRAME_MS = 1000 / 24;

type Ctx = CanvasRenderingContext2D;

/** Vincos do pano: ângulo a partir da ponteira e comprimento, em alturas do corpo. */
const CREASES = [
  [0.3, 1.1],
  [0.62, 0.85],
  [0.98, 0.8],
  [1.32, 0.95],
] as const;

interface Shape {
  /** Corpo, sem as abas. */
  w: number;
  h: number;
  tail: number;
  /** Ramos altos dos lados do título, ou baixos dos lados da frase quando a tela é estreita. */
  laurel: "tall" | "short" | null;
}

/** Faixas de cor da aba, de dentro pra fora: abrem em leque junto com ela. */
const PLEATS: [number, string][] = [
  [0.22, CLOTH.deep],
  [0.42, CLOTH.body],
  [0.58, CLOTH.face],
  [0.68, CLOTH.light],
  [0.86, CLOTH.face],
  [1, CLOTH.body],
];

/** O pano esticado e parado; quem dá o vento é o `wave`. */
function drawCloth(ctx: Ctx, { w, h, tail, laurel }: Shape) {
  const dot = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  };

  // Abas: finas na ponteira, abrindo até embaixo, onde a barra dourada faz duas ondas.
  const foot = h + DROP;
  for (let y = 4; y < foot; y++) {
    const reach = 3 + (tail - 3) * Math.min(1, (y - 4) / (foot - 11)) ** 1.25;
    for (let out = -4; out < reach; out++) {
      const f = (out + 4) / (reach + 4);
      const end = foot - Math.round(f * 4) - Math.round(4 * (1 - Math.abs(Math.sin(Math.PI * 2 * f))));
      if (y >= end) continue;
      const left = end - y;
      const pleat = PLEATS.find(([to]) => f <= to)![1];
      const color = left <= 2 ? CLOTH.deep : left === 3 ? GOLD.shade : left <= 5 ? GOLD.face : pleat;
      dot(-1 - out, y, color);
      dot(w + out, y, color);
    }
  }

  // Corpo: preso só nas ponteiras, cede no meio em cima, faz barriga embaixo e abre pros lados.
  const cx = (w - 1) / 2;
  const bend = (x: number) => Math.min(1, Math.abs(x - cx) / (w / 2)) ** 2;
  const topAt = (x: number) => 3 + Math.round(5 * (1 - bend(x)));
  const endAt = (x: number) => h - Math.round(7 * bend(x));
  const slant = (y: number) => Math.round((y / h) ** 1.3 * 8);
  const inside = (x: number, y: number) => y >= topAt(x) && y < endAt(x) && x >= -slant(y) && x < w + slant(y);
  for (let y = 3; y < h; y++)
    for (let x = -8; x < w + 8; x++) {
      if (!inside(x, y)) continue;
      const down = y - topAt(x);
      const up = endAt(x) - 1 - y;
      const border = !inside(x - 1, y) || !inside(x + 1, y) || !down || !up;
      dot(
        x,
        y,
        border
          ? INK
          : down < 3
            ? CLOTH.face
            : down === 3
              ? GOLD.shade
              : up === 4
                ? GOLD.face
                : up === 3
                  ? GOLD.shade
                  : up < 3
                    ? CLOTH.face
                    : clothAt(x, y),
      );
    }

  // Vincos que saem de cada ponteira e se perdem no meio do pano.
  function clothAt(x: number, y: number) {
    const dx = Math.min(x, w - 1 - x) + 2;
    const dy = y - 3;
    const angle = Math.atan2(dy, dx);
    const far = Math.hypot(dx, dy);
    const crease = CREASES.some(([at, reach]) => far < h * reach && Math.abs(angle - at) < 0.055);
    return crease ? CLOTH.fold : CLOTH.body;
  }

  if (laurel === "tall") drawLaurels(ctx, w, 12, Math.min(34, h - 26), 6);
  if (laurel === "short") drawLaurels(ctx, w, h - 30, 19, 3);
}

/** Folha apontando pra cima e pra fora do galho: deslocamentos a partir dele. */
const LEAF = [
  [1, -1],
  [2, -1],
  [1, -2],
  [2, -2],
  [3, -2],
  [2, -3],
  [3, -3],
] as const;

/** Um ramo de louro de cada lado, curvados pra abraçar o texto. */
function drawLaurels(ctx: Ctx, w: number, top: number, height: number, inset: number) {
  const dot = (x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(inset + x, top + y, 1, 1);
    ctx.fillRect(w - 1 - inset - x, top + y, 1, 1);
  };
  const stem = (y: number) => 3 + Math.round(16 * (y / height - 0.42) ** 2);
  for (let y = 3; y < height; y++) dot(stem(y), y, GOLD.shade);
  for (let y = height - 2; y > 4; y -= 5)
    for (const side of [-1, 1]) for (const [x, up] of LEAF) dot(stem(y) + x * side, y + up, up === -3 ? GOLD.light : GOLD.face);
  for (const [x, y] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
  ] as const)
    dot(stem(3) + x, y, y ? GOLD.face : GOLD.light);
}

/** Contorno escuro em volta de tudo que foi pintado. */
export function outline(image: ImageData) {
  const { width: w, height: h, data } = image;
  const solid = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h && data[(y * w + x) * 4 + 3]! > 0;
  const edge: number[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) edge.push((y * w + x) * 4);
  for (const at of edge) data.set([42, 12, 20, 255], at);
}

/** Ponteira dourada que prende o pano: um cilindro curto com um anel. A da direita é espelhada. */
const CAP = [".ooooooo.", "ollllolgo", "olgggoggo", "olgggoggo", "ogggsogso", "ossssosso", ".ooooooo."];
const CAP_COLOR: Record<string, string> = { o: INK, l: GOLD.light, g: GOLD.face, s: GOLD.shade };

/** As duas ponteiras não se mexem com o vento. */
function drawCaps(ctx: Ctx, w: number) {
  CAP.forEach((row, y) =>
    [...row].forEach((dot, x) => {
      const color = CAP_COLOR[dot];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x - 6, y + 1, 1, 1);
      ctx.fillRect(w + 5 - x, y + 1, 1, 1);
    }),
  );
}

/** Luz das dobras, da mais funda à mais alta. */
const LIGHT = [0.9, 0.95, 1, 1.05, 1.1];

/** Ondula o pano: preso em cima, cada vez mais solto pra baixo e pras abas. `t` em segundos. */
function wave(from: ImageData, to: ImageData, tail: number, t: number) {
  const { width: w, height: h } = from;
  const cx = (w - 1) / 2;
  const inner = cx - SPARE - tail;
  for (let y = 0; y < h; y++) {
    const loose = Math.min(1, y / (h - SPARE)) ** 1.3;
    for (let x = 0; x < w; x++) {
      const flap = Math.max(0, Math.abs(x - cx) - inner) / tail;
      const swing = Math.sin(t * 1.7 - y * 0.09 + (x < cx ? 0 : 0.9)) * (0.8 + flap * 1.8);
      const lift = Math.sin(x * 0.075 - t * 2.1) * 1.5 + Math.sin(x * 0.031 + t * 1.3) * 0.7;
      const sx = Math.round(x + swing * loose);
      const sy = Math.round(y + lift * loose);
      const at = (y * w + x) * 4;
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) {
        to.data[at + 3] = 0;
        continue;
      }
      const source = (sy * w + sx) * 4;
      const fold = Math.sin(x * 0.15 + y * 0.05 - t * 2.1) + 0.6 * Math.sin(x * 0.063 - y * 0.04 - t * 1.2);
      const level = Math.round(2 + fold * 1.25 * (0.35 + loose * 0.65));
      const light = LIGHT[Math.max(0, Math.min(4, level))]!;
      for (let c = 0; c < 3; c++) to.data[at + c] = from.data[source + c]! * light;
      to.data[at + 3] = from.data[source + 3]!;
    }
  }
}

/** O pano que balança atrás do título, desenhado do tamanho do texto que vai nele. */
export function Banner({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion();

  useLayoutEffect(() => {
    const el = box.current!;
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let cloth: ImageData;
    let moved: ImageData;
    let width = 0;
    let tail = TAIL;

    const paint = (t: number) => {
      wave(cloth, moved, tail, t);
      ctx.putImageData(moved, 0, 0);
      ctx.save();
      ctx.translate(tail + SPARE, 0);
      drawCaps(ctx, width);
      ctx.restore();
    };

    const fit = () => {
      const px = Math.min(4, pixelFor(window.innerWidth, window.innerHeight));
      el.style.setProperty("--px", `${px}px`);
      const w = Math.ceil(el.offsetWidth / px);
      const h = Math.ceil(el.offsetHeight / px);
      tail = Math.min(TAIL, Math.floor((window.innerWidth - el.offsetWidth) / 2 / px) - 1);
      const size = { w: w + (tail + SPARE) * 2, h: h + DROP + SPARE };
      const [, c] = layer(size);
      c.translate(tail + SPARE, 0);
      drawCloth(c, { w, h, tail, laurel: window.innerWidth >= 640 ? "tall" : px > 2 ? "short" : null });
      cloth = c.getImageData(0, 0, size.w, size.h);
      outline(cloth);
      moved = ctx.createImageData(size.w, size.h);
      width = w;
      Object.assign(canvas, { width: size.w, height: size.h });
      canvas.style.width = `${size.w * px}px`;
      canvas.style.height = `${size.h * px}px`;
      paint(still ? 0 : performance.now() / 1000);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    window.addEventListener("resize", fit);

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      paint(now / 1000);
    };
    if (!still) frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [still]);

  return (
    <div
      ref={box}
      className="relative grid justify-items-center gap-2 px-[calc(var(--px)*7)] pt-[calc(var(--px)*14)] pb-[calc(var(--px)*9)] sm:px-[calc(var(--px)*21)] [@media(max-height:480px)]:gap-1.5"
    >
      <canvas
        ref={ref}
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 max-w-none -translate-x-1/2 drop-shadow-[0_4px_0_rgb(0_0_0/0.25)]"
        style={{ imageRendering: "pixelated" }}
      />
      {children}
    </div>
  );
}

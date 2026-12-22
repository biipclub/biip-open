import "@fontsource/pixelify-sans/700.css";

export const CREAM = "#f6dcae";
export const INK = "#3b1a12";
export const PIXEL_FONT = "'Pixelify Sans', monospace";

/** Borda de pixel: degraus nos cantos em vez de raio, no mesmo traço do coliseu. */
export const pixelEdge = (color = INK, size = 4) =>
  [`0 -${size}px`, `0 ${size}px`, `-${size}px 0`, `${size}px 0`].map((at) => `${at} 0 0 ${color}`).join(", ");

export const PIXEL_EDGE = `${pixelEdge()}, 0 8px 0 0 rgb(0 0 0 / 0.35)`;

/** Luz de dentro, do fundo escuro até o pé do portão. */
const GLOW = ["#5e1a2a", "#8e2c2f", "#c4502f", "#e8893a", "#ffc163"];

/** A luz num ponto do vão: degraus com a borda pontilhada, como o céu. */
export function glowAt(x: number, y: number, w: number, h: number) {
  const far = Math.hypot((x + 0.5 - w / 2) * 1.1, h - y) / h;
  const step = (1 - far) * GLOW.length + ((x + y) % 2 ? 0.25 : -0.25);
  return GLOW[Math.max(0, Math.min(GLOW.length - 1, Math.floor(step)))]!;
}

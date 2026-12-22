import "@fontsource/pixelify-sans/700.css";

export const CREAM = "#f6dcae";
export const INK = "#3b1a12";
export const PIXEL_FONT = "'Jersey 10', ui-monospace, monospace";
export const BRAND_FONT = "'Pixelify Sans', monospace";

export const pixelEdge = (color = INK, size = 4) =>
  [`0 -${size}px`, `0 ${size}px`, `-${size}px 0`, `${size}px 0`].map((at) => `${at} 0 0 ${color}`).join(", ");

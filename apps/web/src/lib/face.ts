import type { Outfit } from "@connect/shared";
import { drawCharacter, SIDE } from "./character";

export function paint(ctx: CanvasRenderingContext2D, outfit: Outfit, color: string, from = { x: 0, y: 0, side: SIDE }, block = 1) {
  ctx.clearRect(0, 0, from.side * block, from.side * block);
  drawCharacter(outfit, color).forEach((c, i) => {
    const x = (i % SIDE) - from.x;
    const y = Math.floor(i / SIDE) - from.y;
    if (!c || x < 0 || y < 0 || x >= from.side || y >= from.side) return;
    ctx.fillStyle = c;
    ctx.fillRect(x * block, y * block, block, block);
  });
}

/** A pessoa sem câmera na gravação: o mesmo ícone simples do site, em SVG pra caber no canvas. */
export const PERSON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" fill="#f1ece2"><circle cx="128" cy="92" r="52"/><path d="M28 216a100 72 0 0 1 200 0z"/></svg>',
)}`;

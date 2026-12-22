import { BARE, type Outfit, type PublicUser } from "@connect/shared";
import { CLAY } from "../components/clay";
import { drawCharacter, SIDE } from "./character";

/** Recorte do rosto pra bolinha: cabeça e ombros. */
const FACE = { x: 8, y: 8, side: 48 };
/** Cada pixel da arte vira um bloco: o navegador reduz sem comer olho nem contorno. */
const BLOCK = 4;
const faces = new Map<string, string>();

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

/** O rosto de alguém: o personagem montado, senão a foto, senão o castelinho. */
export function faceOf(user: Pick<PublicUser, "avatarUrl" | "clay" | "outfit">) {
  if (!user.outfit && user.avatarUrl) return user.avatarUrl;
  const outfit = user.outfit ?? BARE;
  const key = `${user.clay}:${JSON.stringify(outfit)}`;
  let url = faces.get(key);
  if (!url) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = FACE.side * BLOCK;
    paint(canvas.getContext("2d")!, outfit, CLAY[user.clay], FACE, BLOCK);
    faces.set(key, (url = canvas.toDataURL()));
  }
  return url;
}

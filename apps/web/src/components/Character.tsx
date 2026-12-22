import type { Clay, Outfit } from "@connect/shared";
import { useLayoutEffect, useRef } from "react";
import { SIDE } from "../lib/character";
import { paint } from "../lib/face";
import { CLAY } from "./clay";

const BLOCK = 6;

/** O personagem de corpo inteiro, em pixels. */
export function Character({
  outfit,
  clay,
  block = BLOCK,
  className = "",
}: {
  outfit: Outfit;
  clay: Clay;
  block?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => paint(ref.current!.getContext("2d")!, outfit, CLAY[clay], undefined, block), [outfit, clay, block]);
  return <canvas ref={ref} width={SIDE * block} height={SIDE * block} aria-hidden className={`aspect-square ${className}`} />;
}

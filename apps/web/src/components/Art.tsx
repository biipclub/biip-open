import { useReducedMotion } from "motion/react";
import { useLayoutEffect, useRef } from "react";
import { drawArt, type ArtName } from "./pixelArt";

const FRAME_MS = 1000 / 12;

export function Art({ name, live = false, className = "" }: { name: ArtName; live?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion();

  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    drawArt(ctx, name, 0);
    if (calm) return;
    const host = canvas.closest("button, a, [data-live]");
    let frame = 0;
    let last = 0;
    let began = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      drawArt(ctx, name, (now - began) / 1000 + 0.01);
    };
    const run = () => {
      if (frame) return;
      began = performance.now();
      frame = requestAnimationFrame(loop);
    };
    const rest = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      drawArt(ctx, name, 0);
    };
    if (live) run();
    else {
      host?.addEventListener("pointerenter", run);
      host?.addEventListener("pointerleave", rest);
      host?.addEventListener("focus", run);
      host?.addEventListener("blur", rest);
    }
    return () => {
      cancelAnimationFrame(frame);
      host?.removeEventListener("pointerenter", run);
      host?.removeEventListener("pointerleave", rest);
      host?.removeEventListener("focus", run);
      host?.removeEventListener("blur", rest);
    };
  }, [name, live, calm]);

  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      aria-hidden
      className={`-my-1 size-8 shrink-0 ${className}`}
      style={{ imageRendering: "pixelated" }}
    />
  );
}

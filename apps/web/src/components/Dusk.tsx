import { useLayoutEffect, useRef } from "react";

const DOT = 4;

/** Fundo em faixas de cor com a emenda pontilhada, como o céu do coliseu. As cores vão de cima pra baixo. */
export function Dusk({ colors }: { colors: readonly string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const paint = () => {
      const w = Math.max(1, Math.ceil(canvas.offsetWidth / DOT));
      const h = Math.max(1, Math.ceil(canvas.offsetHeight / DOT));
      Object.assign(canvas, { width: w, height: h });
      const ctx = canvas.getContext("2d")!;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const step = (y / h) * colors.length + ((x + y) % 2 ? 0.2 : -0.2);
          ctx.fillStyle = colors[Math.max(0, Math.min(colors.length - 1, Math.floor(step)))]!;
          ctx.fillRect(x, y, 1, 1);
        }
    };
    paint();
    const watch = new ResizeObserver(paint);
    watch.observe(canvas);
    return () => watch.disconnect();
  }, [colors]);
  return <canvas ref={ref} aria-hidden className="absolute inset-0 size-full" style={{ imageRendering: "pixelated" }} />;
}

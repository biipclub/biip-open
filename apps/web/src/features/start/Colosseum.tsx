import { useReducedMotion } from "motion/react";
import { useEffect, useRef, type RefObject } from "react";
import { DOOR, drawFacade } from "./facade";
import { dissolve, drawArena, drawBehind, drawFront, drawSky, floorFor, gatesOf, layer, makeClouds, pixelFor, type Size } from "./scene";
import type { Weather } from "./weather";

const FRAME_MS = 1000 / 15;
const SWAP_MS = 550;
/** Instante congelado pra quem pede menos movimento: já com o raio aceso na tempestade. */
const STILL_AT = 1;

/** O título fica essa distância acima do centro da tela, em pixels de CSS. */
const TITLE_UP = 84;

/** O que está no canvas agora, pra se dissolver por cima do clima novo. */
function snapshot(canvas: HTMLCanvasElement) {
  if (!canvas.dataset.drawn) return null;
  const [, c] = layer({ w: canvas.width, h: canvas.height });
  c.drawImage(canvas, 0, 0);
  return c;
}

/**
 * O coliseu de fundo, desenhado em código em canvas pequenos e ampliados sem suavizar.
 * De trás pra frente: céu, nuvens e, por cima, a pedra com a chuva.
 * Com `outside` é a fachada vista de fora, com a porta principal logo abaixo desse elemento.
 */
export function Colosseum({ weather, outside }: { weather: Weather; outside?: RefObject<HTMLElement | null> }) {
  const box = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const cloudsRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion() ?? false;

  useEffect(() => {
    const back = backRef.current!;
    const front = frontRef.current!;
    const place = box.current!.parentElement!;
    const planes = [back, front].map((canvas) => ({ canvas, ctx: canvas.getContext("2d")!, before: still ? null : snapshot(canvas) }));
    const size: Size = { w: 0, h: 0, floor: 0 };
    let sky: HTMLCanvasElement;
    let arena: HTMLCanvasElement;
    let clouds: HTMLElement | null = null;

    const began = performance.now();
    const paint = (now: number) => {
      const t = still ? STILL_AT : now / 1000;
      const [far, near] = planes.map((p) => p.ctx) as [CanvasRenderingContext2D, CanvasRenderingContext2D];
      far.drawImage(sky, 0, 0);
      drawBehind(far, size, weather, t);
      near.clearRect(0, 0, size.w, size.h);
      near.drawImage(arena, 0, 0);
      drawFront(near, size, weather, t);
      const progress = (now - began) / SWAP_MS;
      for (const plane of planes) {
        if (!plane.before) continue;
        if (progress >= 1) {
          plane.before = null;
          continue;
        }
        dissolve(plane.before, size, progress);
        plane.ctx.drawImage(plane.before.canvas, 0, 0);
      }
    };

    const fit = () => {
      const { innerWidth, innerHeight } = window;
      const px = pixelFor(innerWidth, innerHeight);
      const w = Math.ceil(innerWidth / px);
      // Numa página comprida a cena acompanha: o coliseu fica na primeira tela e a areia vai até o fim.
      const h = Math.ceil(Math.max(innerHeight, place.clientHeight) / px);
      const screen = Math.ceil(innerHeight / px);
      const under = outside?.current && outside.current.getBoundingClientRect().bottom / px;
      const floor = under ? Math.min(Math.round(under) + DOOR.height + 8, screen - 14) : floorFor(screen, screen / 2 - TITLE_UP / px);
      if (w === size.w && h === size.h && floor === size.floor) return;
      Object.assign(size, { w, h, floor });
      box.current!.style.width = `${w * px}px`;
      box.current!.style.height = `${h * px}px`;
      // O resto da tela sabe por aqui onde as portas estão e onde é o chão.
      const page = place.closest("main") ?? place;
      const gates = gatesOf(size);
      page.style.setProperty("--art", `${px}px`);
      page.style.setProperty("--gate", `${gates.offset * px}px`);
      page.style.setProperty("--gate-y", `${gates.ground * px}px`);
      page.style.setProperty("--ground", `${(size.floor + 1) * px}px`);
      for (const plane of planes) {
        if (plane.canvas.width !== w || plane.canvas.height !== h) {
          Object.assign(plane.canvas, { width: w, height: h });
          plane.before = null;
        }
        plane.canvas.dataset.drawn = "1";
      }
      sky = drawSky(size, weather, outside ? 0.8 : 0.5);
      arena = (outside ? drawFacade : drawArena)(size, weather);
      clouds?.remove();
      clouds = makeClouds(size, px, weather, still);
      cloudsRef.current!.append(clouds);
      paint(performance.now());
    };
    fit();
    if (!still) clouds!.animate([{ opacity: 0 }, { opacity: 1 }], SWAP_MS);
    window.addEventListener("resize", fit);
    const watch = new ResizeObserver(fit);
    watch.observe(place);
    // A fonte chega depois e muda a altura do pano: o botão desce e a porta vai junto.
    if (outside?.current?.parentElement) watch.observe(outside.current.parentElement);

    let frame = 0;
    let last = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < FRAME_MS) return;
      last = now;
      paint(now);
    };
    if (!still) frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      watch.disconnect();
      const old = clouds!;
      if (still) return old.remove();
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SWAP_MS, fill: "forwards" });
      // Relógio, e não o fim da animação: com a aba escondida ela não anda e as nuvens velhas ficariam.
      setTimeout(() => old.remove(), SWAP_MS);
    };
  }, [weather, still, outside]);

  const plane = "absolute inset-0 size-full max-w-none";
  return (
    <div ref={box} aria-hidden className="absolute top-0 left-1/2 -translate-x-1/2">
      <canvas ref={backRef} className={plane} style={{ imageRendering: "pixelated" }} />
      <div ref={cloudsRef} className="absolute inset-0" />
      <canvas ref={frontRef} className={plane} style={{ imageRendering: "pixelated" }} />
    </div>
  );
}

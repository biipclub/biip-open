import { useLayoutEffect, useRef } from "react";
import type { Recording } from "@connect/shared";
import { BARE } from "@connect/shared";
import { Character } from "../../components/Character";
import { SPOTLIGHT } from "../home/spotlight";

/** Lado de um pixel da capa: 160 por 90, o mesmo tamanho de ponto dos castelinhos. */
const W = 160;
const H = 90;
const SAND = 72;

/** Um fim de dia por gravação, pra não ficar tudo igual na lista: céu de cima pra baixo, sol, muro e vão dos arcos. */
const SCENES = [
  { sky: ["#3a1230", "#6b1d3c", "#a83a45", "#de7348"], sun: "#ffc163", wall: "#5e1a2e", arch: "#3b0f22" },
  { sky: ["#1b1538", "#2c2152", "#463069", "#6c4480"], sun: "#f6e3bd", wall: "#321a4a", arch: "#1e1032" },
  { sky: ["#4a2350", "#8a3a5c", "#d1695a", "#f2ad66"], sun: "#ffe0a0", wall: "#7a2a48", arch: "#4d1833" },
  { sky: ["#17264a", "#264670", "#477b94", "#93b8a8"], sun: "#fbe6b4", wall: "#2b3a63", arch: "#1a2444" },
] as const;

const hashOf = (id: string) => [...id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 0);

/** A arena vista de dentro no fim do dia: céu, sol, o muro com os arcos e a areia. */
function Scene({ id }: { id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const hash = hashOf(id);
    const scene = SCENES[hash % SCENES.length]!;
    const sunX = 28 + ((hash >>> 4) % 5) * 26;
    const box = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    for (let y = 0; y < SAND; y++)
      for (let x = 0; x < W; x++) {
        const step = (y / 50) * scene.sky.length + ((x + y) % 2 ? 0.12 : -0.12);
        const inSun = Math.hypot(x - sunX, y - 26) < 11;
        box(x, y, 1, 1, inSun ? scene.sun : scene.sky[Math.max(0, Math.min(3, Math.floor(step)))]!);
      }
    // O muro abaixa no meio, como a arquibancada da arena.
    for (let x = 0; x < W; x++) {
      const top = 38 + Math.round(9 * Math.sin((Math.PI * x) / W));
      box(x, top, 1, SAND - top, scene.wall);
      box(x, top, 1, 1, scene.sky[2]);
      const across = (x % 20) - 9.5;
      if (Math.abs(across) < 6) {
        const arch = top + 13 - Math.round(Math.sqrt(36 - across * across));
        box(x, arch, 1, SAND - 3 - arch, scene.arch);
      }
    }
    box(0, SAND, W, H - SAND, "#d79b6a");
    box(0, SAND, W, 1, "#b9784f");
    for (let i = 0; i < 7; i++) box((hash >>> i) % 150, SAND + 4 + ((i * 5) % 13), 8 + (i % 3) * 4, 1, "#c4855a");
  }, [id]);
  return <canvas ref={ref} width={W} height={H} className="absolute inset-0 size-full" style={{ imageRendering: "pixelated" }} />;
}

/** Quanto mais gente na capa, menor cada um. */
const SIZE = ["", "w-[44%]", "w-[40%] -mx-[2%]", "w-[36%] -mx-[3%]"];

/** Quem apresentou vem primeiro, depois quem mais estava na sala. */
const castOf = (r: Recording) =>
  [...new Map([...r.chapters.flatMap((c) => c.presenter ?? []), ...r.people].map((p) => [p.id, p])).values()].slice(0, 3);

/** A capa de uma gravação: quem participou, de pé na areia da arena, ou a foto do convidado. */
export function Cover({ recording }: { recording: Recording }) {
  const cast = castOf(recording);
  const guest = recording.eventId ? SPOTLIGHT[recording.eventId] : undefined;
  return (
    <span aria-hidden className="absolute inset-0 overflow-hidden">
      <Scene id={recording.id} />
      {guest?.photo && guest.sticker ? (
        <img
          src={guest.photo}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute bottom-0 left-1/2 h-[96%] w-auto max-w-none -translate-x-1/2"
        />
      ) : (
        <span className="absolute inset-x-0 bottom-[2%] flex justify-center transition-transform duration-200 group-hover:-translate-y-2">
          {cast.map((p) => (
            <Character
              key={p.id}
              outfit={p.outfit ?? BARE}
              clay={p.clay}
              block={1}
              className={`[image-rendering:pixelated] ${SIZE[cast.length]}`}
            />
          ))}
        </span>
      )}
    </span>
  );
}

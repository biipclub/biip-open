import { useLayoutEffect, useRef, useState } from "react";
import { useGo } from "../../components/Href";
import { CREAM, glowAt, INK, PIXEL_FONT, pixelEdge } from "../start/pixel";
import { WhatsApp } from "./WhatsApp";

/** Vão da porta do cenário, em pixels da arte (o mesmo arco de scene.ts). */
const W = 17;
const H = 25;
const R = 8;

function Glow() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    for (let x = 0; x < W; x++) {
      const curve = R - Math.round(Math.sqrt(R * R - (x - R) ** 2));
      for (let y = curve; y < H; y++) {
        ctx.fillStyle = glowAt(x, y, W, H);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }, []);
  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      aria-hidden
      className="absolute bottom-0 left-1/2 -translate-x-1/2 transition-[filter] group-hover:brightness-125"
      style={{ width: `calc(var(--art) * ${W})`, height: `calc(var(--art) * ${H})`, imageRendering: "pixelated" }}
    />
  );
}

/** Uma porta que já existe no cenário, agora acesa, com letreiro e clicável. */
function Door({ side, sign, onClick }: { side: "left" | "right"; sign: string; onClick: () => void }) {
  const left = side === "left";
  return (
    <button
      type="button"
      onClick={onClick}
      className="group absolute -translate-x-1/2 cursor-pointer"
      style={{
        left: `calc(50% ${left ? "-" : "+"} var(--gate) + var(--art) / 2)`,
        top: "calc(var(--gate-y) - var(--art) * 28)",
        width: "calc(var(--art) * 23)",
        height: "calc(var(--art) * 28)",
      }}
    >
      <Glow />
      {/* No celular a porta fica colada na borda: o letreiro alinha por dentro da tela. */}
      <span
        className={`absolute bottom-[calc(100%+16px)] grid w-max max-w-[92px] px-2 py-1.5 text-center text-[14px] leading-none font-bold transition-transform group-hover:-translate-y-0.5 sm:left-1/2 sm:max-w-[170px] sm:-translate-x-1/2 sm:px-3 sm:py-2 sm:text-[21px] ${left ? "max-sm:left-1.5" : "max-sm:right-1.5"}`}
        style={{ background: CREAM, color: INK, fontFamily: PIXEL_FONT, boxShadow: pixelEdge(INK, 3) }}
      >
        {sign}
        <i aria-hidden className="absolute top-full left-3 h-4 w-1" style={{ background: INK }} />
        <i aria-hidden className="absolute top-full right-3 h-4 w-1" style={{ background: INK }} />
      </span>
    </button>
  );
}

/** As duas portas dos lados: o grupo e as gravações. Vive dentro da cena, que diz onde elas estão. */
export function Doors() {
  const go = useGo();
  const [group, setGroup] = useState(false);
  return (
    <>
      <Door side="left" sign="Grupo do WhatsApp" onClick={() => setGroup(true)} />
      <Door side="right" sign="Gravações" onClick={() => go("/gravacoes")} />
      {group && <WhatsApp onClose={() => setGroup(false)} />}
    </>
  );
}

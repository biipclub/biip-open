import { ArrowLeft } from "@phosphor-icons/react";
import { useReducedMotion, motion } from "motion/react";
import type { Outfit } from "@connect/shared";
import { Character } from "../components/Character";
import { useGo } from "../components/Href";
import { Notes } from "../components/Island";
import { PixelButton } from "../components/PixelButton";
import { Colosseum } from "../features/start/Colosseum";
import { CREAM, INK, PIXEL_EDGE, PIXEL_FONT } from "../features/start/pixel";
import { useWeather } from "../features/start/useWeather";
import { useMe } from "../lib/queries";
import { useTitle } from "../lib/useTitle";

/** Saiu com a tocha pra procurar a página. */
const SEEKER: Outfit = { head: "legionario", clothes: "toga-vermelha", hand: "tocha" };

/** Endereço que não existe: 404 no meio da arena, com um castelinho no lugar do zero. */
export function NotFound() {
  const go = useGo();
  const me = useMe();
  const still = useReducedMotion();
  const { weather } = useWeather();
  useTitle("Página não encontrada");
  return (
    <main data-theme="dark" className="arena-chrome relative min-h-svh overflow-x-clip bg-[#431022]">
      <div className="fixed inset-0 overflow-hidden">
        <Colosseum weather={weather} />
      </div>
      <div className="relative grid justify-items-center px-6 pb-8">
        <div className="grid min-h-[calc(var(--ground)+32px)] grid-rows-[1fr_auto] justify-items-center gap-8 pt-8">
          <div
            className="grid max-w-[420px] gap-1.5 self-center px-7 py-5 text-center"
            style={{ background: CREAM, color: INK, boxShadow: PIXEL_EDGE }}
          >
            <h1 className="text-[26px] leading-none font-bold sm:text-[30px]" style={{ fontFamily: PIXEL_FONT }}>
              Essa página não existe
            </h1>
            <p className="text-[15px] leading-snug font-medium">O link pode estar errado ou a página saiu do ar.</p>
          </div>
          <div
            role="img"
            aria-label="404"
            className="flex items-end justify-center text-[clamp(130px,min(38vw,40svh),340px)] leading-[0.72] font-bold"
            style={{ fontFamily: PIXEL_FONT, color: CREAM, textShadow: `0 0.03em 0 ${INK}` }}
          >
            4
            <motion.span
              className="-mx-[0.06em] -mb-[0.05em] w-[0.92em] origin-bottom"
              animate={still ? undefined : { rotate: [0, -4, 0, 4, 0] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
            >
              <Character outfit={SEEKER} clay={me?.clay ?? "ember"} className="w-full [image-rendering:pixelated]" />
            </motion.span>
            4
          </div>
        </div>
        <PixelButton tone="gold" size="lg" icon={ArrowLeft} className="mt-8" onClick={() => go(me ? "/arena" : "/")}>
          {me ? "Voltar pra arena" : "Voltar pro início"}
        </PixelButton>
      </div>
      <Notes />
    </main>
  );
}

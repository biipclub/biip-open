import { motion } from "motion/react";
import { ArrowUpRight, ArrowCounterClockwise as RotateCcw } from "@phosphor-icons/react";
import type { Recording, RoomSummary } from "@connect/shared";
import { duration } from "../../lib/format";
import { Crumbs } from "../../components/Crumbs";
import { Href, useGo } from "../../components/Href";
import { Notes } from "../../components/Island";
import { spring } from "../../components/motion";
import { PixelButton } from "../../components/PixelButton";
import { Colosseum } from "../start/Colosseum";
import { CREAM, INK, PIXEL_FONT, pixelEdge } from "../start/pixel";
import { useWeather } from "../start/useWeather";

interface Props {
  room: RoomSummary | undefined;
  seconds: number;
  recording: Recording | null;
  onBack: () => void;
}

export function Ended({ room, seconds, recording, onBack }: Props) {
  const go = useGo();
  const { weather } = useWeather();
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#431022] px-6 py-16">
      <div className="absolute inset-0 overflow-hidden">
        <Colosseum weather={weather} />
      </div>
      {seconds > 60 && <Crumbs count={28} className="pointer-events-none absolute inset-0" />}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
        className="arena-paper relative grid w-full max-w-[520px] justify-items-center gap-7 p-7 text-center sm:p-10"
        style={{ background: CREAM, color: INK, boxShadow: pixelEdge(INK, 6) }}
      >
        <div className="grid gap-3">
          <h1
            className="text-[40px] leading-none font-bold [font-variant-ligatures:none] sm:text-[52px]"
            style={{ fontFamily: PIXEL_FONT }}
          >
            Valeu por vir
          </h1>
          <p className="text-[16px] font-medium">
            {duration(seconds)} em <b className="font-bold">{room?.title ?? "sala"}</b>
          </p>
        </div>
        {recording ? (
          <Href href={`/gravacoes/${recording.id}`} className="flex w-full items-center gap-4 bg-card p-4 text-left hover:bg-well">
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="text-[13px] font-medium text-mute">Gravação salva</span>
              <b className="truncate text-[16px] font-bold">{recording.title}</b>
              <span className="text-[13px] text-mute">O vídeo, o resumo e a transcrição ficam pra sempre.</span>
            </span>
            <ArrowUpRight weight="bold" className="size-5 shrink-0" />
          </Href>
        ) : (
          <p className="max-w-[380px] text-[15px] text-mute">Se o evento foi gravado, a gravação e o resumo aparecem em Gravações.</p>
        )}
        <div className="flex flex-wrap justify-center gap-5">
          <PixelButton tone="wine" onClick={() => go("/arena")}>
            Voltar pra arena
          </PixelButton>
          <PixelButton icon={RotateCcw} onClick={onBack}>
            Entrar de novo
          </PixelButton>
        </div>
      </motion.section>
      <Notes />
    </main>
  );
}

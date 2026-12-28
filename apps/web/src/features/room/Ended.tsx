import { CassetteTape } from "@phosphor-icons/react";
import type { Recording, RoomSummary } from "@connect/shared";
import { Biipo, Says } from "../../components/Biipo";
import { Button } from "../../components/Button";
import { Crumbs } from "../../components/Crumbs";
import { Dots } from "../../components/Dots";
import { Href, useGo } from "../../components/Href";
import { Notes } from "../../components/Island";
import { duration } from "../../lib/format";

interface Props {
  room: RoomSummary | undefined;
  seconds: number;
  recording: Recording | null;
  onBack: () => void;
}

export function Ended({ room, seconds, recording, onBack }: Props) {
  const go = useGo();
  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-canvas px-5 py-12 text-text">
      <Dots edge="bottom" />
      <Crumbs />
      <div className="relative grid w-full max-w-[440px] justify-items-center gap-6 text-center">
        <div className="relative">
          <Biipo is="waving" className="h-40 w-auto" />
          <Says className="absolute -top-3 left-[80%]">até a próxima!</Says>
        </div>
        <div className="grid gap-2">
          <h1 className="display text-[34px] leading-tight font-semibold">Valeu por vir</h1>
          <p className="text-[15px] text-mute">
            Você ficou {duration(seconds)} em {room?.title ?? "sala"}.
          </p>
        </div>
        {recording ? (
          <Href href={`/gravacoes/${recording.id}`} className="flex w-full press items-center gap-3.5 card p-4 text-left hover:shadow-lift">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
              <CassetteTape weight="fill" className="size-5" />
            </span>
            <span className="grid min-w-0">
              <b className="truncate text-[14.5px] font-semibold">{recording.title}</b>
              <span className="text-[12.5px] text-mute">A gravação foi salva</span>
            </span>
          </Href>
        ) : (
          <p className="text-[13.5px] text-mute">Se o evento foi gravado, a gravação e o resumo aparecem em Gravações.</p>
        )}
        <div className="flex flex-wrap justify-center gap-2.5">
          <Button tone="primary" size="lg" onClick={() => go("/")}>
            Voltar pro início
          </Button>
          <Button size="lg" onClick={onBack}>
            Entrar de novo
          </Button>
        </div>
      </div>
      <Notes />
    </main>
  );
}

import { ChatCircleDots, PresentationChart, type Icon as Glyph } from "@phosphor-icons/react";
import type { ClientMessage } from "@connect/shared";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { PIXEL_FONT } from "../start/pixel";

/** O lugar da pessoa em cada fila, contando de 1; `null` é fora dela. */
export interface Places {
  ask: number | null;
  present: number | null;
  onStage: boolean;
}

/** A mão levantada: perguntar ou apresentar, cada um com a sua fila. */
export function RaiseHand({ places, send, onClose }: { places: Places; send: (m: ClientMessage) => void; onClose: () => void }) {
  const pick = (m: ClientMessage) => {
    send(m);
    onClose();
  };
  return (
    <PixelDialog title="Levantar a mão" width={600} onClose={onClose}>
      <div className="grid gap-5 overflow-y-auto px-5 pt-1 pb-8 sm:grid-cols-2 sm:px-7">
        <Choice
          icon={ChatCircleDots}
          title="Perguntar"
          about="Você entra na fila de perguntas e fala quando chamarem."
          place={places.ask}
          onPick={() => pick({ t: "hand", up: places.ask === null })}
        />
        <Choice
          icon={PresentationChart}
          title="Apresentar"
          about="Você entra na fila do palco pra mostrar o seu projeto."
          place={places.present}
          busy={places.onStage ? "Você está no palco agora" : undefined}
          onPick={() => pick({ t: "lineup:me", on: places.present === null })}
        />
      </div>
    </PixelDialog>
  );
}

function Choice({
  icon: Icon,
  title,
  about,
  place,
  busy,
  onPick,
}: {
  icon: Glyph;
  title: string;
  about: string;
  place: number | null;
  busy?: string;
  onPick: () => void;
}) {
  const status = busy ?? (place && `Você é o ${place}º da fila`);
  return (
    <section className="grid grid-rows-[auto_auto_1fr_auto] gap-3 bg-card p-5 pixel-frame-sm">
      <Icon weight="fill" className="size-9 text-accent" />
      <h3 className="text-[26px] leading-none font-bold" style={{ fontFamily: PIXEL_FONT }}>
        {title}
      </h3>
      <p className="mb-2 text-[15px] leading-snug font-medium">{status || about}</p>
      <PixelButton tone={place ? "cream" : "wine"} disabled={!!busy} onClick={onPick} aria-label={place ? `Sair da fila: ${title}` : title}>
        {place ? "Sair da fila" : "Entrar na fila"}
      </PixelButton>
    </section>
  );
}

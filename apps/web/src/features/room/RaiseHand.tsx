import type { ClientMessage } from "@connect/shared";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";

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
      <div className="grid gap-3 overflow-y-auto px-4 pb-5 sm:grid-cols-2">
        <Choice
          title="Perguntar"
          about="Você entra na fila de perguntas e fala quando chamarem."
          place={places.ask}
          onPick={() => pick({ t: "hand", up: places.ask === null })}
        />
        <Choice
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
  title,
  about,
  place,
  busy,
  onPick,
}: {
  title: string;
  about: string;
  place: number | null;
  busy?: string;
  onPick: () => void;
}) {
  const status = busy ?? (place && `Você é o ${place}º da fila`);
  return (
    <section className="grid grid-rows-[auto_1fr_auto] justify-items-start gap-2 border border-line bg-well p-3">
      <h3 className="text-[13px] font-bold">{title}</h3>
      <p className="text-[12px] leading-normal">{status || about}</p>
      <PixelButton tone={place ? "cream" : "wine"} disabled={!!busy} onClick={onPick} aria-label={place ? `Sair da fila: ${title}` : title}>
        {place ? "Sair da fila" : "Entrar na fila"}
      </PixelButton>
    </section>
  );
}

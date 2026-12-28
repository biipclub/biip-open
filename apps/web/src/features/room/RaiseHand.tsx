import type { ClientMessage } from "@connect/shared";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";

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
    <Modal title="Levantar a mão" width={600} onClose={onClose}>
      <div className="grid gap-3 overflow-y-auto px-6 pb-6 sm:grid-cols-2">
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
    </Modal>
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
    <section className="grid grid-rows-[auto_1fr_auto] gap-2 rounded-[20px] bg-fill p-4">
      <h3 className="text-[16px] font-semibold">{title}</h3>
      <p className="text-[13.5px] leading-snug text-mute">{status || about}</p>
      <Button
        wide
        className="mt-2"
        tone={place ? "inverse" : "primary"}
        disabled={!!busy}
        onClick={onPick}
        aria-label={place ? `Sair da fila: ${title}` : title}
      >
        {place ? "Sair da fila" : "Entrar na fila"}
      </Button>
    </section>
  );
}

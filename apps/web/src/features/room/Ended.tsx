import type { Recording, RoomSummary } from "@connect/shared";
import { HnPage, Pipes, TextButton } from "../../components/Hn";
import { Href } from "../../components/Href";
import { duration } from "../../lib/format";

interface Props {
  room: RoomSummary | undefined;
  seconds: number;
  recording: Recording | null;
  onBack: () => void;
}

export function Ended({ room, seconds, recording, onBack }: Props) {
  return (
    <HnPage>
      <div className="grid gap-3 px-1 text-[13px] leading-normal">
        <h1 className="text-[15px]">Valeu por vir</h1>
        <p>
          Você ficou {duration(seconds)} em {room?.title ?? "sala"}.
        </p>
        {recording ? (
          <p>
            A gravação foi salva:{" "}
            <Href href={`/gravacoes/${recording.id}`} className="underline">
              {recording.title}
            </Href>
          </p>
        ) : (
          <p className="text-mute">Se o evento foi gravado, a gravação e o resumo aparecem em gravações.</p>
        )}
        <p>
          <Pipes>
            <Href href="/" className="underline">
              voltar pro início
            </Href>
            <TextButton onClick={onBack} className="underline">
              entrar de novo
            </TextButton>
          </Pipes>
        </p>
      </div>
    </HnPage>
  );
}

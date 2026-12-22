import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { Recording } from "@connect/shared";
import { Input } from "../../components/Field";
import { TextButton } from "../../components/Hn";
import { notify } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { plural } from "../../lib/format";
import { recordingsQuery, useDropRecording, useRenameRecording } from "../../lib/queries";
import { recordedAt, RecordingItem } from "../recordings/RecordingItem";

type Editing = { act: "rename" | "drop"; recording: Recording } | null;

/** Tudo que foi gravado: achar, assistir, trocar o nome e apagar. */
export function Videos() {
  const list = useQuery(recordingsQuery);
  const [typed, setTyped] = useState("");
  const [editing, setEditing] = useState<Editing>(null);
  const q = typed.trim().toLowerCase();
  const found = (list.data ?? []).filter((r) => `${r.title} ${recordedAt(r)}`.toLowerCase().includes(q));
  const close = () => setEditing(null);
  return (
    <div className="overflow-y-auto px-2 py-3">
      <div className="flex flex-wrap items-center gap-3 px-1">
        <div className="w-full max-w-[300px]">
          <Input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Nome ou dia"
            aria-label="Buscar gravação"
          />
        </div>
        {list.data && <span className="text-[11px] text-mute">{plural(list.data.length, "gravação", "gravações")}</span>}
      </div>
      {list.isError && <p className="mt-4 px-1 text-[13px]">Não deu pra carregar as gravações.</p>}
      {list.data && !found.length && (
        <p className="mt-4 px-1 text-[13px]">{q ? `Nenhuma gravação com “${typed.trim()}”.` : "Nada gravado ainda."}</p>
      )}
      <ol className="mt-4">
        {found.map((r, i) => (
          <RecordingItem key={r.id} recording={r} n={i + 1}>
            <TextButton aria-label={`Renomear ${r.title}`} onClick={() => setEditing({ act: "rename", recording: r })}>
              renomear
            </TextButton>
            <TextButton aria-label={`Apagar ${r.title}`} onClick={() => setEditing({ act: "drop", recording: r })}>
              apagar
            </TextButton>
          </RecordingItem>
        ))}
      </ol>
      {editing?.act === "rename" && <Rename recording={editing.recording} onClose={close} />}
      {editing?.act === "drop" && <Drop recording={editing.recording} onClose={close} />}
    </div>
  );
}

function Rename({ recording, onClose }: { recording: Recording; onClose: () => void }) {
  const [title, setTitle] = useState(recording.title);
  const rename = useRenameRecording();
  const save = (e: FormEvent) => {
    e.preventDefault();
    rename.mutate(
      { id: recording.id, title: title.trim() },
      {
        onSuccess: () => {
          notify("nome trocado", "ok");
          onClose();
        },
      },
    );
  };
  return (
    <PixelDialog title="Renomear" width={480} onClose={onClose}>
      <form onSubmit={save} className="grid gap-4 px-4 pb-5">
        <Input autoFocus maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nome da gravação" />
        <Failed error={rename.error} />
        <PixelButton type="submit" tone="gold" disabled={!title.trim() || rename.isPending} className="justify-self-start">
          Salvar
        </PixelButton>
      </form>
    </PixelDialog>
  );
}

function Drop({ recording, onClose }: { recording: Recording; onClose: () => void }) {
  const drop = useDropRecording();
  return (
    <PixelDialog title="Apagar?" width={480} onClose={onClose}>
      <div className="grid gap-4 px-4 pb-5">
        <p className="text-[13px] leading-normal">
          “{recording.title}” de {recordedAt(recording)} some pra todo mundo, com o vídeo e o resumo. Não dá pra recuperar.
        </p>
        <Failed error={drop.error} />
        <PixelButton
          tone="wine"
          disabled={drop.isPending}
          className="justify-self-start"
          onClick={() =>
            drop.mutate(recording.id, {
              onSuccess: () => {
                notify("gravação apagada", "ok");
                onClose();
              },
            })
          }
        >
          Apagar gravação
        </PixelButton>
      </div>
    </PixelDialog>
  );
}

function Failed({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="text-[13px] text-danger">
        {error.message}
      </p>
    )
  );
}

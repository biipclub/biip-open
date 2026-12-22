import { PencilSimple, Play, Trash } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { Recording } from "@connect/shared";
import { Input } from "../../components/Field";
import { notify } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { day, duration, plural, time, weekdayOf } from "../../lib/format";
import { recordingsQuery, useDropRecording, useRenameRecording } from "../../lib/queries";
import { Cover } from "../recordings/Cover";

type Editing = { act: "rename" | "drop"; recording: Recording } | null;

const whenOf = (r: Recording) => `${weekdayOf(r.startedAt)}, ${day(r.startedAt)} às ${time(r.startedAt)}`;

/** Tudo que foi gravado: achar, assistir, trocar o nome e apagar. */
export function Videos() {
  const list = useQuery(recordingsQuery);
  const [typed, setTyped] = useState("");
  const [editing, setEditing] = useState<Editing>(null);
  const q = typed.trim().toLowerCase();
  const found = (list.data ?? []).filter((r) => `${r.title} ${whenOf(r)}`.toLowerCase().includes(q));
  const close = () => setEditing(null);
  return (
    <div className="overflow-y-auto px-6 pt-1 pb-10">
      <div className="flex flex-wrap items-center gap-4">
        <div className="w-full max-w-[420px]">
          <Input
            type="search"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Nome ou dia"
            aria-label="Buscar gravação"
          />
        </div>
        {list.data && <span className="text-[14px] font-medium">{plural(list.data.length, "gravação", "gravações")}</span>}
      </div>
      {list.isError && <p className="mt-6 text-[15px] font-medium">Não deu pra carregar as gravações.</p>}
      {list.data && !found.length && (
        <p className="mt-6 text-[15px] font-medium">{q ? `Nenhuma gravação com “${typed.trim()}”.` : "Nada gravado ainda."}</p>
      )}
      <ul className="mt-5 grid">
        {found.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-5 gap-y-4 border-t-4 border-chrome-line py-4">
            <span className="relative aspect-video w-32 shrink-0 max-sm:hidden">
              <Cover recording={r} />
            </span>
            <span className="grid min-w-0 flex-1 gap-1 leading-tight max-sm:basis-full">
              <b className="text-[17px] font-bold">{r.title}</b>
              <span className="text-[14px] font-medium text-chrome-mute first-letter:uppercase">
                {whenOf(r)}, {duration(r.duration)}, {plural(r.people.length, "pessoa", "pessoas")}
                {!r.playable && ", só o resumo"}
              </span>
            </span>
            <span className="flex gap-4">
              <PixelButton size="sm" tone="gold" icon={Play} aria-label={`Assistir ${r.title}`} href={`/gravacoes/${r.id}`}>
                Assistir
              </PixelButton>
              <PixelButton
                size="sm"
                icon={PencilSimple}
                aria-label={`Renomear ${r.title}`}
                onClick={() => setEditing({ act: "rename", recording: r })}
              >
                Renomear
              </PixelButton>
              <PixelButton
                size="sm"
                tone="wine"
                icon={Trash}
                aria-label={`Apagar ${r.title}`}
                onClick={() => setEditing({ act: "drop", recording: r })}
              >
                <span className="max-sm:sr-only">Apagar</span>
              </PixelButton>
            </span>
          </li>
        ))}
      </ul>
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
      <form onSubmit={save} className="grid gap-6 px-5 pt-1 pb-7 sm:px-7">
        <Input autoFocus maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nome da gravação" />
        <Failed error={rename.error} />
        <PixelButton type="submit" tone="gold" disabled={!title.trim() || rename.isPending} className="mb-1 sm:justify-self-start">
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
      <div className="grid gap-6 px-5 pt-1 pb-7 sm:px-7">
        <p className="text-[16px] leading-snug font-medium">
          “{recording.title}” de {whenOf(recording)} some pra todo mundo, com o vídeo e o resumo. Não dá pra recuperar.
        </p>
        <Failed error={drop.error} />
        <PixelButton
          tone="wine"
          icon={Trash}
          disabled={drop.isPending}
          className="mb-1 sm:justify-self-start"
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
      <p role="alert" className="text-[15px] font-bold text-[#8e2436]">
        {error.message}
      </p>
    )
  );
}

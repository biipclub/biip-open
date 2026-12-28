import { CassetteTape, PencilSimple, Trash } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import type { Recording } from "@connect/shared";
import { Input } from "../../components/Field";
import { Empty } from "../../components/Empty";
import { Href } from "../../components/Href";
import { PageHead } from "../../components/Page";
import { notify } from "../../components/Island";
import { Button, RoundButton } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { duration, plural } from "../../lib/format";
import { recordingsQuery, useDropRecording, useRenameRecording } from "../../lib/queries";
import { recordedAt } from "../recordings/when";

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
    <>
      <PageHead title="Vídeos" text={list.data && plural(list.data.length, "gravação", "gravações")} />
      <Input
        type="search"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        placeholder="Nome ou dia"
        aria-label="Buscar gravação"
        className="mb-4 max-w-[360px]"
      />
      <div className="card p-1.5">
        {list.isError && <Empty title="Não deu pra carregar as gravações." />}
        {list.data && !found.length && (
          <Empty pose="magnifier" title={q ? `Nenhuma gravação com “${typed.trim()}”.` : "Nada gravado ainda."} />
        )}
        <ul className="grid gap-0.5">
          {found.map((r) => (
            <li key={r.id} className="flex items-center gap-2 rounded-[16px] px-3 py-2.5 hover:bg-fill">
              <Href href={`/gravacoes/${r.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
                  <CassetteTape weight="fill" className="size-5" />
                </span>
                <span className="grid min-w-0 gap-0.5 leading-tight">
                  <b className="truncate text-[14.5px] font-semibold group-hover:text-accent-ink">{r.title}</b>
                  <span className="truncate text-[12.5px] text-mute">
                    {recordedAt(r)} · {duration(r.duration)}
                    {!r.playable && " · vídeo indisponível"}
                  </span>
                </span>
              </Href>
              <RoundButton
                icon={PencilSimple}
                size="sm"
                label={`Renomear ${r.title}`}
                onClick={() => setEditing({ act: "rename", recording: r })}
              />
              <RoundButton icon={Trash} size="sm" label={`Apagar ${r.title}`} onClick={() => setEditing({ act: "drop", recording: r })} />
            </li>
          ))}
        </ul>
      </div>
      {editing?.act === "rename" && <Rename recording={editing.recording} onClose={close} />}
      {editing?.act === "drop" && <Drop recording={editing.recording} onClose={close} />}
    </>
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
    <Modal title="Renomear" width={480} onClose={onClose}>
      <form onSubmit={save} className="grid gap-4 px-6 pb-6">
        <Input autoFocus maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nome da gravação" />
        <Failed error={rename.error} />
        <Button type="submit" tone="primary" size="lg" wide busy={rename.isPending} disabled={!title.trim()}>
          Salvar
        </Button>
      </form>
    </Modal>
  );
}

function Drop({ recording, onClose }: { recording: Recording; onClose: () => void }) {
  const drop = useDropRecording();
  return (
    <Modal title="Apagar?" width={480} onClose={onClose}>
      <div className="grid gap-4 px-6 pb-6">
        <p className="text-[15px] leading-relaxed text-mute">
          “{recording.title}” de {recordedAt(recording)} some pra todo mundo, com o vídeo e o resumo. Não dá pra recuperar.
        </p>
        <Failed error={drop.error} />
        <Button
          tone="danger"
          size="lg"
          wide
          busy={drop.isPending}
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
        </Button>
      </div>
    </Modal>
  );
}

function Failed({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="rounded-[14px] bg-burn-soft px-4 py-3 text-[13px] text-burn">
        {error.message}
      </p>
    )
  );
}

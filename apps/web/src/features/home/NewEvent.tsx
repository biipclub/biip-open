import { useState } from "react";
import { nextTersaas, type ConnectEvent, type EventKind } from "@connect/shared";
import { useCreateEvent, useDropEvent, useUpdateEvent } from "../../lib/queries";
import { ConfirmButton } from "../../components/ConfirmButton";
import { Input, Label, Select, TextArea } from "../../components/Field";
import { notify } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { Switch } from "../../components/Switch";
import { KIND } from "./kinds";

const KINDS: { id: EventKind; text: string }[] = [
  { id: "tersaas", text: "o encontro da semana, com fila" },
  { id: "pitch", text: "pitches com voto ao vivo" },
  { id: "board", text: "quadro aberto pra colar e votar" },
  { id: "convidado", text: "alguém de fora conversa com a sala" },
  { id: "livre", text: "bate-papo sem roteiro" },
];

const localValue = (d: Date) => new Date(d.getTime() - 3 * 3600_000).toISOString().slice(0, 16);

const formOf = (event?: ConnectEvent) => ({
  kind: event?.kind ?? ("pitch" as EventKind),
  title: event?.title ?? "",
  description: event?.description ?? "",
  at: localValue(event ? new Date(event.startsAt) : nextTersaas()),
  length: event?.duration ?? 60,
  weekly: event?.weekly ?? false,
});

export function NewEvent({ open, ...rest }: { open: boolean; onClose: () => void; event?: ConnectEvent }) {
  return open && <Form {...rest} />;
}

function Form({ onClose, event }: { onClose: () => void; event?: ConnectEvent }) {
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const drop = useDropEvent();
  const [form, setForm] = useState(() => formOf(event));
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      kind: form.kind,
      title: form.title.trim() || KIND[form.kind],
      description: form.description.trim(),
      startsAt: new Date(`${form.at}:00-03:00`).toISOString(),
      duration: form.length,
      weekly: form.weekly,
    };
    const done = (text: string) => () => {
      notify(text, "ok");
      onClose();
    };
    if (event) update.mutate({ id: event.id, input }, { onSuccess: done("evento atualizado") });
    else create.mutate(input, { onSuccess: done("evento marcado") });
  };

  return (
    <PixelDialog title={event ? "Editar evento" : "Marcar evento"} width={600} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5 overflow-y-auto px-5 pt-1 pb-7 sm:px-7">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {KINDS.map((k) => (
            <button
              type="button"
              key={k.id}
              onClick={() => set({ kind: k.id })}
              aria-pressed={form.kind === k.id}
              className={`grid press content-start gap-0.5 rounded-[16px] p-3 text-left ${form.kind === k.id ? "bg-accent text-on-accent" : "bg-well shadow-[inset_0_0_0_1px_var(--line)] hover:bg-fill"}`}
            >
              <b className="text-[13.5px] font-semibold">{KIND[k.id]}</b>
              <span className={`text-[12px] leading-snug ${form.kind === k.id ? "opacity-80" : "text-mute"}`}>{k.text}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ev-title">Nome</Label>
          <Input
            id="ev-title"
            value={form.title}
            onChange={(e) => set({ title: e.target.value.slice(0, 80) })}
            placeholder={KIND[form.kind]}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ev-about" hint="opcional">
            Sobre o quê
          </Label>
          <TextArea
            id="ev-about"
            rows={2}
            value={form.description}
            onChange={(e) => set({ description: e.target.value.slice(0, 280) })}
            placeholder="uma ou duas linhas pra quem for decidir se vai"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
          <div className="grid gap-2">
            <Label htmlFor="ev-at" hint="horário de brasília">
              Quando
            </Label>
            <Input id="ev-at" type="datetime-local" value={form.at} onChange={(e) => set({ at: e.target.value })} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ev-len">Duração</Label>
            <Select id="ev-len" value={form.length} onChange={(e) => set({ length: Number(e.target.value) })}>
              {[30, 45, 60, 90, 120].map((m) => (
                <option key={m} value={m}>
                  {m < 60 ? `${m} min` : `${Math.floor(m / 60)}h${m % 60 ? "30" : ""}`}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <label className="flex items-center justify-between gap-3 rounded-[16px] bg-well px-4 py-3 text-[14px] shadow-[inset_0_0_0_1px_var(--line)]">
          Repete toda semana
          <Switch on={form.weekly} onChange={(weekly) => set({ weekly })} label="repete toda semana" />
        </label>
        {(create.isError || update.isError || drop.isError) && (
          <p role="alert" className="text-[15px] font-bold text-danger">
            Não deu pra salvar agora. Tenta de novo.
          </p>
        )}
        <div className="flex items-center gap-2 pb-1">
          {event && (
            <ConfirmButton
              size="md"
              busy={drop.isPending}
              onConfirm={() =>
                drop.mutate(event.id, {
                  onSuccess: () => {
                    notify("evento apagado", "ok");
                    onClose();
                  },
                })
              }
            >
              Apagar
            </ConfirmButton>
          )}
          <PixelButton type="submit" size="sm" tone="wine" disabled={create.isPending || update.isPending} className="ml-auto">
            {event ? "Salvar" : "Marcar evento"}
          </PixelButton>
        </div>
      </form>
    </PixelDialog>
  );
}

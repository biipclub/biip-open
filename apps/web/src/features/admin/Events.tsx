import { PencilSimple, Play, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { ConnectEvent, Platform } from "@connect/shared";
import { PixelButton } from "../../components/PixelButton";
import { NewEvent } from "../home/NewEvent";
import { whenOf } from "../home/when";

/** Todos os eventos marcados: marcar, editar, apagar (dentro do editar) e começar qualquer um. */
export function Events({
  events,
  open,
  onStart,
}: {
  events: ConnectEvent[];
  open: Platform["open"];
  onStart: (event: ConnectEvent) => void;
}) {
  const [form, setForm] = useState<ConnectEvent | "new" | null>(null);
  return (
    <div className="overflow-y-auto px-6 pt-1 pb-10">
      <PixelButton size="sm" tone="gold" icon={Plus} onClick={() => setForm("new")}>
        Marcar evento
      </PixelButton>
      {events.length ? (
        <ul className="mt-5 grid">
          {events.map((e) => (
            <li key={e.id} className="flex items-center gap-4 border-t-4 border-chrome-line py-4">
              <span className="grid min-w-0 flex-1 gap-1 leading-tight">
                <b className="text-[17px] font-bold">{e.title}</b>
                <span className="text-[14px] font-medium text-chrome-mute">
                  {open?.roomId === e.roomId ? "Aberto agora" : whenOf(e)}
                  {e.weekly && ", toda semana"}
                </span>
              </span>
              {!open && (
                <PixelButton size="sm" tone="gold" icon={Play} aria-label={`Começar ${e.title}`} onClick={() => onStart(e)}>
                  <span className="max-sm:sr-only">Começar</span>
                </PixelButton>
              )}
              <PixelButton size="sm" icon={PencilSimple} aria-label={`Editar ${e.title}`} onClick={() => setForm(e)}>
                <span className="max-sm:sr-only">Editar</span>
              </PixelButton>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-[15px] font-medium">Nenhum evento marcado.</p>
      )}
      {form && <NewEvent open onClose={() => setForm(null)} event={form === "new" ? undefined : form} />}
    </div>
  );
}

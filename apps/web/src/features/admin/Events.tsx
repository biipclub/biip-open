import { useState } from "react";
import type { ConnectEvent, Platform } from "@connect/shared";
import { Item, Pipes, TextButton } from "../../components/Hn";
import { PixelButton } from "../../components/PixelButton";
import { NewEvent } from "../home/NewEvent";
import { whenOf } from "../home/when";

/** Todos os eventos marcados: marcar, editar e apagar (dentro do editar). */
export function Events({ events, open }: { events: ConnectEvent[]; open: Platform["open"] }) {
  const [form, setForm] = useState<ConnectEvent | "new" | null>(null);
  return (
    <div className="overflow-y-auto px-2 py-3">
      <PixelButton size="sm" className="mb-4 ml-1" onClick={() => setForm("new")}>
        Marcar evento
      </PixelButton>
      {events.length ? (
        <ol>
          {events.map((e, i) => (
            <Item
              key={e.id}
              n={i + 1}
              link={(arrow) => (
                <TextButton className="text-left" onClick={() => setForm(e)}>
                  {arrow}
                  {e.title}
                </TextButton>
              )}
            >
              <Pipes>
                <span>
                  {open?.roomId === e.roomId ? "ao vivo agora" : whenOf(e)}
                  {e.weekly && ", toda semana"}
                </span>
                <TextButton aria-label={`Editar ${e.title}`} onClick={() => setForm(e)}>
                  editar
                </TextButton>
              </Pipes>
            </Item>
          ))}
        </ol>
      ) : (
        <p className="px-1 text-[13px]">Nenhum evento marcado.</p>
      )}
      {form && <NewEvent open onClose={() => setForm(null)} event={form === "new" ? undefined : form} />}
    </div>
  );
}

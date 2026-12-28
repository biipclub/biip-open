import { CalendarPlus, PencilSimple } from "@phosphor-icons/react";
import { useState } from "react";
import type { ConnectEvent, Platform } from "@connect/shared";
import { Button } from "../../components/Button";
import { Empty } from "../../components/Empty";
import { Chip, PageHead } from "../../components/Page";
import { KIND } from "../home/kinds";
import { NewEvent } from "../home/NewEvent";
import { whenOf } from "../home/when";

/** Todos os eventos marcados: marcar, editar e apagar (dentro do editar). */
export function Events({ events, open }: { events: ConnectEvent[]; open: Platform["open"] }) {
  const [form, setForm] = useState<ConnectEvent | "new" | null>(null);
  return (
    <>
      <PageHead
        title="Eventos"
        action={
          <Button tone="primary" icon={CalendarPlus} onClick={() => setForm("new")}>
            Marcar evento
          </Button>
        }
      />
      <div className="card p-1.5">
        {events.length ? (
          <ul className="grid gap-0.5">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3 rounded-[16px] px-3 py-3 hover:bg-fill">
                <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
                  <b className="truncate text-[15px] font-semibold">{e.title}</b>
                  <span className="text-[13px] text-mute">
                    {whenOf(e)}
                    {e.weekly && ", toda semana"}
                  </span>
                </span>
                {open?.roomId === e.roomId ? (
                  <Chip tone="live">ao vivo</Chip>
                ) : (
                  <span className="max-sm:hidden">
                    <Chip>{KIND[e.kind]}</Chip>
                  </span>
                )}
                <Button size="sm" icon={PencilSimple} aria-label={`Editar ${e.title}`} onClick={() => setForm(e)}>
                  Editar
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty pose="writing" title="Nenhum evento marcado." />
        )}
      </div>
      {form && <NewEvent open onClose={() => setForm(null)} event={form === "new" ? undefined : form} />}
    </>
  );
}

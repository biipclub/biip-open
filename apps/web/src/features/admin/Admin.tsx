import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { Broadcast, CalendarStar, CassetteTape, UsersThree } from "@phosphor-icons/react";
import { useState } from "react";
import type { ConnectEvent, Platform } from "@connect/shared";
import { useNow } from "../../components/Clock";
import { ThemeButton } from "../../app/Bar";
import { Empty } from "../../components/Empty";
import { Wordmark } from "../../components/Wordmark";
import { Notes, notify } from "../../components/Island";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { api } from "../../lib/api";
import { clockTime } from "../../lib/format";
import { eventsQuery, keys, platformQuery, queryClient } from "../../lib/queries";
import { leftUntil } from "../home/when";
import { ModPanel } from "../room/ModPanel";
import { Events } from "./Events";
import { People } from "./People";
import { Videos } from "./Videos";
import { useTitle } from "../../lib/useTitle";

const TABS = {
  sala: { label: "Sala", icon: Broadcast },
  eventos: { label: "Eventos", icon: CalendarStar },
  videos: { label: "Vídeos", icon: CassetteTape },
  pessoas: { label: "Pessoas", icon: UsersThree },
};
type Tab = keyof typeof TABS;

const route = getRouteApi("/signed-in/admin");

/** A tela do administrador: uma só, com o evento, a call, os vídeos e as pessoas. */
export function Admin() {
  const wanted = route.useSearch().aba ?? "sala";
  // O clima era do cenário antigo: o link salvo cai na sala.
  const aba: Tab = wanted === "clima" ? "sala" : wanted;
  const platform = useQuery(platformQuery);
  const events = useQuery(eventsQuery);
  const [ending, setEnding] = useState(false);
  const open = platform.data?.open ?? null;
  const list = [...(events.data ?? [])].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const next = list.find((e) => e.roomId !== open?.roomId);
  // Sem ninguém na sala, mostra a do próximo evento: dá pra preparar tema, música e quadro antes.
  const roomId = open?.roomId ?? next?.roomId;

  useTitle("Administração");

  return (
    <main className="flex h-svh flex-col overflow-hidden bg-chrome text-chrome-text">
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 md:px-4">
        <Link to="/" className="group px-1.5" aria-label="biip club, início">
          <Wordmark collapse />
        </Link>
        <nav aria-label="administração" className="flex [scrollbar-width:none] gap-1 overflow-x-auto max-sm:order-last max-sm:w-full">
          {(Object.keys(TABS) as Tab[]).map((tab) => {
            const { label, icon: Icon } = TABS[tab];
            const active = tab === aba;
            return (
              <Link
                key={tab}
                to="/admin"
                search={{ aba: tab }}
                aria-current={active ? "page" : undefined}
                className={`flex h-10 shrink-0 items-center gap-2 rounded-[13px] px-3.5 text-[14px] font-medium transition-colors ${active ? "bg-chrome-fill text-chrome-text" : "text-chrome-mute hover:bg-chrome-hover hover:text-chrome-text"}`}
              >
                <Icon className={`size-[19px] ${active ? "text-accent-ink" : ""}`} weight={active ? "fill" : "duotone"} />
                {label}
              </Link>
            );
          })}
        </nav>
        <span className="ml-auto">
          <ThemeButton />
        </span>
      </header>
      {platform.data && events.data ? (
        <>
          <StageBar open={open} next={next} onEnd={() => setEnding(true)} />
          {aba === "sala" && roomId ? (
            <div className="flex min-h-0 flex-1 flex-col">
              <ModPanel key={`${roomId}-${open?.openedAt}`} roomId={roomId} />
            </div>
          ) : (
            <div className="mx-2 mb-2 min-h-0 flex-1 overflow-y-auto rounded-[28px] bg-canvas text-text">
              <div className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-8">
                {aba === "sala" && <Empty title="Marca um evento na aba Eventos pra ter uma sala aqui." />}
                {aba === "eventos" && <Events events={list} open={open} />}
                {aba === "videos" && <Videos />}
                {aba === "pessoas" && <People />}
              </div>
            </div>
          )}
        </>
      ) : platform.isError || events.isError ? (
        <Empty title="Não deu pra carregar a administração.">
          <Button
            onClick={() => {
              void platform.refetch();
              void events.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </Empty>
      ) : null}
      {ending && open && <End title={open.title} onClose={() => setEnding(false)} />}
      <Notes />
    </main>
  );
}

/** Sempre à vista: o evento que está ao vivo ou o próximo. A sala abre sozinha, aqui só dá pra encerrar. */
function StageBar({ open, next, onEnd }: { open: Platform["open"]; next?: ConnectEvent; onEnd: () => void }) {
  const now = useNow(1000).getTime();
  return (
    <section aria-label="Evento" className="flex shrink-0 items-center justify-between gap-4 px-4 pb-3 md:px-6">
      <span className="flex min-w-0 items-center gap-3">
        {open && <i className="live-dot size-2.5 shrink-0" />}
        <span className="grid min-w-0 leading-snug">
          <b className="truncate text-[16px] font-semibold">{open?.title ?? next?.title ?? "Nenhum evento marcado"}</b>
          <span className="text-[12.5px] text-chrome-mute tabular">
            {open
              ? `Ao vivo há ${clockTime(Math.max(0, Math.floor((now - Date.parse(open.openedAt)) / 1000)))}`
              : next && Date.parse(next.startsAt) > now
                ? `Sala vazia, o evento começa em ${leftUntil(next.startsAt, now)}`
                : "Sala vazia"}
          </span>
        </span>
      </span>
      {open && (
        <Button size="sm" tone="danger" onClick={onEnd}>
          Encerrar
        </Button>
      )}
    </section>
  );
}

function End({ title, onClose }: { title: string; onClose: () => void }) {
  const act = useMutation({
    mutationFn: api.endEvent,
    onSuccess: (now) => {
      queryClient.setQueryData(keys.platform, now);
      void queryClient.invalidateQueries({ queryKey: keys.events });
      void queryClient.invalidateQueries({ queryKey: keys.rooms });
      notify("evento encerrado", "ok");
      onClose();
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: keys.platform }),
  });
  return (
    <Modal title="Encerrar o evento?" width={480} onClose={onClose}>
      <div className="grid gap-4 px-6 pb-6">
        <p className="text-[15px] leading-relaxed text-mute">
          Todo mundo em “{title}” sai da sala na hora. Quem quiser ainda pode entrar de novo.
        </p>
        {act.isError && (
          <p role="alert" className="rounded-[14px] bg-burn-soft px-4 py-3 text-[13px] text-burn">
            {act.error.message}
          </p>
        )}
        <Button tone="danger" size="lg" wide busy={act.isPending} onClick={() => act.mutate()}>
          Encerrar evento
        </Button>
      </div>
    </Modal>
  );
}

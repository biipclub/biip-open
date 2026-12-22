import { ArrowLeft, Play, Stop } from "@phosphor-icons/react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ConnectEvent, Platform } from "@connect/shared";
import { useNow } from "../../components/Clock";
import { useGo } from "../../components/Href";
import { Notes, notify } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { api } from "../../lib/api";
import { clockTime } from "../../lib/format";
import { eventsQuery, keys, platformQuery, queryClient } from "../../lib/queries";
import { leftUntil, whenOf } from "../home/when";
import { ModPanel } from "../room/ModPanel";
import { CREAM, INK, PIXEL_FONT, pixelEdge } from "../start/pixel";
import { Climate } from "./Climate";
import { Events } from "./Events";
import { People } from "./People";
import { Videos } from "./Videos";
import { useTitle } from "../../lib/useTitle";

const TABS = { sala: "Sala", eventos: "Eventos", videos: "Vídeos", clima: "Clima", pessoas: "Pessoas" };
type Tab = keyof typeof TABS;

const route = getRouteApi("/signed-in/admin");

/** O que está prestes a acontecer com a porta da arena, esperando confirmação. */
type Ask = { start: ConnectEvent } | "end" | null;

/** A tela do administrador: uma só, com o evento, a call, o clima e as pessoas. */
export function Admin() {
  const { aba = "sala" } = route.useSearch();
  const platform = useQuery(platformQuery);
  const events = useQuery(eventsQuery);
  const [ask, setAsk] = useState<Ask>(null);
  const open = platform.data?.open ?? null;
  const list = [...(events.data ?? [])].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  const next = list.find((e) => e.roomId !== open?.roomId);
  // Sem nada aberto, a sala é a do próximo evento: dá pra preparar tema, música e quadro antes de começar.
  const roomId = open?.roomId ?? next?.roomId;

  useTitle("Administração");

  return (
    <main className="arena-chrome flex h-svh flex-col overflow-hidden bg-chrome text-chrome-text">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-4 px-5 pt-5 pb-4">
        <h1 className="text-[26px] leading-none font-bold [font-variant-ligatures:none] sm:text-[32px]" style={{ fontFamily: PIXEL_FONT }}>
          Administração
        </h1>
        <nav aria-label="administração" className="flex gap-1 max-md:order-last max-md:w-full">
          {(Object.keys(TABS) as Tab[]).map((tab) => (
            <Link
              key={tab}
              to="/admin"
              search={{ aba: tab }}
              aria-current={tab === aba ? "page" : undefined}
              className={`grid h-10 flex-1 place-items-center px-1.5 text-[14px] font-bold sm:px-5 sm:text-[15px] ${tab === aba ? "" : "hover:bg-chrome-fill"}`}
              style={tab === aba ? { background: CREAM, color: INK } : undefined}
            >
              {TABS[tab]}
            </Link>
          ))}
        </nav>
        <BackToArena />
      </header>
      {platform.data && events.data ? (
        <>
          <StageBar open={open} next={next} onAsk={setAsk} />
          <div className="flex min-h-0 flex-1 flex-col">
            {aba === "sala" &&
              (roomId ? (
                <ModPanel key={`${roomId}-${open?.openedAt}`} roomId={roomId} />
              ) : (
                <p className="m-auto px-6 text-center text-[16px] font-medium">Marca um evento na aba Eventos pra ter uma sala aqui.</p>
              ))}
            {aba === "eventos" && <Events events={list} open={open} onStart={(start) => setAsk({ start })} />}
            {aba === "videos" && <Videos />}
            {aba === "clima" && <Climate weather={platform.data.weather} />}
            {aba === "pessoas" && <People />}
          </div>
        </>
      ) : platform.isError || events.isError ? (
        <div className="m-auto grid justify-items-center gap-6 px-6 text-center">
          <p className="text-[16px] font-medium">Não deu pra carregar a administração.</p>
          <PixelButton
            onClick={() => {
              void platform.refetch();
              void events.refetch();
            }}
          >
            Tentar de novo
          </PixelButton>
        </div>
      ) : null}
      {ask && <Confirm ask={ask} open={open} onClose={() => setAsk(null)} />}
      <Notes />
    </main>
  );
}

function BackToArena() {
  const go = useGo();
  return (
    <PixelButton size="sm" icon={ArrowLeft} onClick={() => go("/arena")}>
      Arena
    </PixelButton>
  );
}

/** Sempre à vista: a porta está aberta ou trancada, e o botão que muda isso. */
function StageBar({ open, next, onAsk }: { open: Platform["open"]; next?: ConnectEvent; onAsk: (ask: Ask) => void }) {
  const now = useNow(1000).getTime();
  return (
    <section
      aria-label="Evento"
      className="mx-5 mt-1 mb-5 flex shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-5"
      style={{ background: CREAM, color: INK, boxShadow: pixelEdge("#7a3a3a", 4) }}
    >
      <span className="grid min-w-0 gap-1 leading-tight">
        <b className="truncate text-[17px] font-bold">{open?.title ?? next?.title ?? "Nenhum evento marcado"}</b>
        <span className="text-[14px] font-medium tabular">
          {open
            ? `Porta aberta há ${clockTime(Math.max(0, Math.floor((now - Date.parse(open.openedAt)) / 1000)))}`
            : next
              ? Date.parse(next.startsAt) > now
                ? `Porta trancada, começa em ${leftUntil(next.startsAt, now)}`
                : "Porta trancada, já deu a hora"
              : "Porta trancada"}
        </span>
      </span>
      {open ? (
        <PixelButton size="sm" tone="wine" icon={Stop} onClick={() => onAsk("end")}>
          Encerrar
        </PixelButton>
      ) : (
        next && (
          <PixelButton size="sm" tone="gold" icon={Play} onClick={() => onAsk({ start: next })}>
            Começar
          </PixelButton>
        )
      )}
    </section>
  );
}

function Confirm({ ask, open, onClose }: { ask: NonNullable<Ask>; open: Platform["open"]; onClose: () => void }) {
  const ending = ask === "end";
  const act = useMutation({
    mutationFn: () => (ending ? api.endEvent() : api.startEvent(ask.start.id)),
    onSuccess: (now) => {
      queryClient.setQueryData(keys.platform, now);
      void queryClient.invalidateQueries({ queryKey: keys.events });
      void queryClient.invalidateQueries({ queryKey: keys.rooms });
      notify(ending ? "evento encerrado" : "a porta está aberta", "ok");
      onClose();
    },
    // Pode ter trancado a porta e falhado ao avisar a sala: mostra o estado de verdade.
    onError: () => void queryClient.invalidateQueries({ queryKey: keys.platform }),
  });
  return (
    <PixelDialog title={ending ? "Encerrar o evento?" : "Começar o evento?"} width={480} onClose={onClose}>
      <div className="grid gap-6 px-5 pt-1 pb-7 sm:px-7">
        <p className="text-[16px] leading-snug font-medium">
          {ending
            ? `Quem está em “${open?.title ?? "evento"}” sai da sala na hora e a porta da arena tranca.`
            : `A porta da arena abre pra todo mundo em “${ask.start.title}”. Está marcado pra ${whenOf(ask.start).toLowerCase()}.`}
        </p>
        {act.isError && (
          <p role="alert" className="text-[15px] font-bold text-[#8e2436]">
            {act.error.message}
          </p>
        )}
        <PixelButton
          tone={ending ? "wine" : "gold"}
          icon={ending ? Stop : Play}
          disabled={act.isPending}
          onClick={() => act.mutate()}
          className="mb-1 sm:justify-self-start"
        >
          {ending ? "Encerrar evento" : "Começar evento"}
        </PixelButton>
      </div>
    </PixelDialog>
  );
}

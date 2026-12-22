import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import type { ConnectEvent, Platform } from "@connect/shared";
import { useNow } from "../../components/Clock";
import { Pipes, TopLine } from "../../components/Hn";
import { Notes, notify } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { api } from "../../lib/api";
import { clockTime } from "../../lib/format";
import { eventsQuery, keys, platformQuery, queryClient } from "../../lib/queries";
import { leftUntil } from "../home/when";
import { ModPanel } from "../room/ModPanel";
import { Events } from "./Events";
import { People } from "./People";
import { Videos } from "./Videos";
import { useTitle } from "../../lib/useTitle";

const TABS = { sala: "sala", eventos: "eventos", videos: "vídeos", pessoas: "pessoas" };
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
      <TopLine />
      <nav aria-label="administração" className="shrink-0 px-3 py-2 text-[13px]">
        <Pipes>
          {(Object.keys(TABS) as Tab[]).map((tab) => (
            <Link
              key={tab}
              to="/admin"
              search={{ aba: tab }}
              aria-current={tab === aba ? "page" : undefined}
              className="hover:underline aria-[current=page]:font-bold pointer-coarse:py-2"
            >
              {TABS[tab]}
            </Link>
          ))}
        </Pipes>
      </nav>
      {platform.data && events.data ? (
        <>
          <StageBar open={open} next={next} onEnd={() => setEnding(true)} />
          <div className="flex min-h-0 flex-1 flex-col">
            {aba === "sala" &&
              (roomId ? (
                <ModPanel key={`${roomId}-${open?.openedAt}`} roomId={roomId} />
              ) : (
                <p className="px-3 py-4 text-[13px]">Marca um evento na aba Eventos pra ter uma sala aqui.</p>
              ))}
            {aba === "eventos" && <Events events={list} open={open} />}
            {aba === "videos" && <Videos />}
            {aba === "pessoas" && <People />}
          </div>
        </>
      ) : platform.isError || events.isError ? (
        <div className="grid justify-items-start gap-3 px-3 py-4">
          <p className="text-[13px]">Não deu pra carregar a administração.</p>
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
      {ending && open && <End title={open.title} onClose={() => setEnding(false)} />}
      <Notes />
    </main>
  );
}

/** Sempre à vista: o evento que está ao vivo ou o próximo. A sala abre sozinha, aqui só dá pra encerrar. */
function StageBar({ open, next, onEnd }: { open: Platform["open"]; next?: ConnectEvent; onEnd: () => void }) {
  const now = useNow(1000).getTime();
  return (
    <section aria-label="Evento" className="flex shrink-0 items-center justify-between gap-4 border-y border-line bg-well px-3 py-2">
      <span className="grid min-w-0 leading-snug">
        <b className="truncate text-[14px] font-normal">{open?.title ?? next?.title ?? "Nenhum evento marcado"}</b>
        <span className="text-[11px] text-mute tabular">
          {open
            ? `Ao vivo há ${clockTime(Math.max(0, Math.floor((now - Date.parse(open.openedAt)) / 1000)))}`
            : next && Date.parse(next.startsAt) > now
              ? `Sala vazia, o evento começa em ${leftUntil(next.startsAt, now)}`
              : "Sala vazia"}
        </span>
      </span>
      {open && (
        <PixelButton size="sm" tone="wine" onClick={onEnd}>
          Encerrar
        </PixelButton>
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
    <PixelDialog title="Encerrar o evento?" width={480} onClose={onClose}>
      <div className="grid gap-4 px-4 pb-5">
        <p className="text-[13px] leading-normal">Todo mundo em “{title}” sai da sala na hora. Quem quiser ainda pode entrar de novo.</p>
        {act.isError && (
          <p role="alert" className="text-[13px] text-danger">
            {act.error.message}
          </p>
        )}
        <PixelButton tone="wine" disabled={act.isPending} onClick={() => act.mutate()} className="justify-self-start">
          Encerrar evento
        </PixelButton>
      </div>
    </PixelDialog>
  );
}

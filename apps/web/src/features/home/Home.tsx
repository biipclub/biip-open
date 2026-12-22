import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useNow } from "../../components/Clock";
import { Notes } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { eventsQuery, keys, platformQuery, queryClient, roomsQuery } from "../../lib/queries";
import { Colosseum } from "../start/Colosseum";
import { CREAM } from "../start/pixel";
import { useWeather } from "../start/useWeather";
import { ArenaBar } from "./ArenaBar";
import { Doors } from "./Doors";
import { Gate } from "./Gate";
import { NextEvent, Sign } from "./NextEvent";
import { endOf } from "./when";

/** A arena, por dentro do coliseu: o próximo evento no pano, a porta da sala no meio, o grupo e as gravações dos lados. */
export function Home() {
  const navigate = useNavigate();
  const now = useNow(1000).getTime();
  const events = useQuery(eventsQuery);
  const rooms = useQuery(roomsQuery).data ?? [];
  const platform = useQuery(platformQuery);
  const { weather } = useWeather();
  const open = platform.data?.open ?? null;
  const [next] = (events.data ?? [])
    .filter((e) => endOf(e) > now && e.roomId !== open?.roomId)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  // Começou ou acabou: a agenda e as salas mudaram junto.
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: keys.events });
    void queryClient.invalidateQueries({ queryKey: keys.rooms });
  }, [open?.roomId]);

  // Sem evento aberto, uma sala avulsa que ainda tenha gente também destranca a porta.
  const live = open ? rooms.find((r) => r.id === open.roomId) : rooms.find((r) => r.live);
  const room = open
    ? { id: open.roomId, title: open.title, count: live?.count ?? 0, people: live?.people ?? [] }
    : live && { id: live.id, title: live.title, count: live.count, people: live.people };

  return (
    <main className="relative min-h-svh overflow-x-clip bg-[#431022]">
      <div className="absolute inset-0 overflow-hidden">
        <Colosseum weather={weather} />
        <Doors />
      </div>
      {/* Por cima da cena só o que é clicável recebe o clique: o resto deixa passar pras portas. */}
      <div className="pointer-events-none relative grid gap-9 px-6 pt-6 pb-20 sm:gap-10 sm:px-8 [&_:is(a,button,dialog)]:pointer-events-auto">
        {/* Vai até onde o portão começa: assim ele pisa no chão da cena em qualquer tela. */}
        <div className="grid min-h-[calc(var(--ground)-204px)] content-start gap-9 sm:min-h-[calc(var(--ground)-256px)] sm:gap-10">
          <ArenaBar />
          {room ? (
            <section aria-label="Ao vivo" className="grid justify-items-center text-center" style={{ color: CREAM }}>
              <Sign above="Ao vivo agora" title={room.title} />
            </section>
          ) : next ? (
            <NextEvent key={next.id} event={next} />
          ) : (
            <section className="grid min-h-[220px] content-start justify-items-center gap-7 text-center" style={{ color: CREAM }}>
              {events.isError ? (
                <>
                  <Sign title="Ops" note="Não deu pra carregar os eventos." />
                  <PixelButton onClick={() => events.refetch()}>Tentar de novo</PixelButton>
                </>
              ) : (
                !events.isPending && <Sign title="Arena livre" note="Nenhum evento marcado por enquanto." />
              )}
            </section>
          )}
        </div>
        {!platform.isPending && !events.isPending && (
          <Gate room={room} next={next} now={now} onEnter={() => room && navigate({ to: "/sala/$roomId", params: { roomId: room.id } })} />
        )}
      </div>
      <Notes />
    </main>
  );
}

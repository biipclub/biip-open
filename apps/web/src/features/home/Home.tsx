import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useNow } from "../../components/Clock";
import { Notes } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { eventsQuery, keys, platformQuery, queryClient, roomsQuery } from "../../lib/queries";
import { Colosseum } from "../start/Colosseum";
import { CREAM } from "../start/pixel";
import { enterArena } from "../start/enter";
import { PLACES, useSpots, type Spot } from "../start/stage";
import { useWeather } from "../start/useWeather";
import { ArenaBar } from "./ArenaBar";
import { Doors } from "./Doors";
import { Duel } from "./Duel";
import { Gate } from "./Gate";
import { NextEvent, Sign } from "./NextEvent";
import { endOf } from "./when";

export function Home() {
  const navigate = useNavigate();
  const now = useNow(1000).getTime();
  const events = useQuery(eventsQuery);
  const rooms = useQuery(roomsQuery).data ?? [];
  const platform = useQuery(platformQuery);
  const { weather } = useWeather();
  const page = useRef<HTMLElement>(null);
  const spots = useSpots(page, weather.id);
  const open = platform.data?.open ?? null;
  const [next] = (events.data ?? [])
    .filter((e) => endOf(e) > now && e.roomId !== open?.roomId)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));

  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: keys.events });
    void queryClient.invalidateQueries({ queryKey: keys.rooms });
  }, [open?.roomId]);

  const live = open ? rooms.find((r) => r.id === open.roomId) : rooms.find((r) => r.live);
  const room = open
    ? { id: open.roomId, title: open.title, count: live?.count ?? 0, people: live?.people ?? [] }
    : live && { id: live.id, title: live.title, count: live.count, people: live.people };

  const camera = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLDivElement>(null);
  const entering = useRef(false);
  const dive = async (spot: Spot, ready: Promise<unknown>, go: () => Promise<unknown>) => {
    if (entering.current) return;
    entering.current = true;
    const cam = camera.current!;
    cam.style.transformOrigin = `${spot.left + spot.width / 2}px ${spot.top + spot.height * 0.55}px`;
    try {
      await enterArena({ scene: cam, props: [sign.current!], ready, go });
    } finally {
      entering.current = false;
    }
  };
  const enter = () =>
    room && spots && void dive(spots.gate, import("../room/Room"), () => navigate({ to: "/sala/$roomId", params: { roomId: room.id } }));
  const watch = (spot: Spot) => {
    const pause = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380;
    setTimeout(() => void dive(spot, import("../recordings/Recordings"), () => navigate({ to: "/gravacoes" })), pause);
  };

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    camera.current!.animate([{ scale: 1.16 }, { scale: 1 }], { duration: 1100, easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
  }, []);

  return (
    <main ref={page} className="relative h-svh min-h-[720px] overflow-hidden bg-[#431022]">
      <div ref={camera} className="absolute inset-0 origin-[50%_70%]">
        <Colosseum weather={weather} inside />
        {spots && (
          <div data-ground className="pointer-events-none absolute inset-0 [&_:is(a,button,dialog)]:pointer-events-auto">
            <Doors mood={weather.id} spots={spots} ways={PLACES[weather.id].portal.ways} onRecordings={watch} />
            {!platform.isPending && !events.isPending && (
              <Gate
                mood={weather.id}
                scale={spots.scale}
                portal={PLACES[weather.id].portal}
                spot={spots.gate}
                compact={!spots.wide}
                room={room}
                next={next}
                now={now}
                onEnter={enter}
              />
            )}
          </div>
        )}
        {spots?.wide && <Duel />}
      </div>
      <div className="pointer-events-none relative px-6 pt-6 sm:px-8 [&_:is(a,button,dialog)]:pointer-events-auto">
        <div className="grid content-start gap-7">
          <ArenaBar />
          <div ref={sign} className="xl:-mt-[60px]">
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
        </div>
      </div>
      <Notes />
    </main>
  );
}

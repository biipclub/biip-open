import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ConnectEvent, PublicUser } from "@connect/shared";
import { Avatar } from "../../components/Avatar";
import { CLAY } from "../../components/clay";
import { useNow } from "../../components/Clock";
import { Pipes, TopLine } from "../../components/Hn";
import { Notes } from "../../components/Island";
import { PixelButton } from "../../components/PixelButton";
import { PixelDialog } from "../../components/PixelDialog";
import { unlockAudio } from "../../lib/audio";
import { googleCalendarUrl } from "../../lib/calendar";
import { plural } from "../../lib/format";
import { eventsQuery, roomQuery, useMe } from "../../lib/queries";
import { LoginSteps } from "../auth/Login";
import { leftUntil, whenOf } from "../home/when";
import { joinCall } from "./active";
import { DeviceStep } from "./DeviceStep";

const TILES = 9;

/** A call vista de fora: o palco com quem já está lá e, por cima, o que falta pra entrar (conta, câmera e microfone). */
export function Lobby({ roomId, loading = false }: { roomId?: string; loading?: boolean }) {
  const me = useMe();
  const navigate = useNavigate();
  const room = useQuery({ ...roomQuery(roomId ?? ""), enabled: !!roomId, refetchInterval: 20_000 }).data;
  const event = useQuery(eventsQuery).data?.find((e) => e.roomId === roomId);
  const waiting = loading || (!!roomId && !room);
  const soon = !room?.live && event && Date.parse(event.startsAt) > Date.now() ? event : undefined;

  const step = !me?.onboarded ? "login" : waiting || !roomId ? null : "devices";
  // Fechar vale só pro passo atual: quando o próximo chega, o modal volta.
  const [closed, setClosed] = useState<typeof step>(null);
  const body = useRef<HTMLDivElement>(null);
  const showing = step !== null && step !== closed;

  // O diálogo abre com o foco no "fechar"; aqui a pessoa já quer digitar.
  useEffect(() => {
    if (showing && step === "login") body.current?.querySelector("input")?.focus();
  }, [showing, step]);

  // A call já vem baixando enquanto a pessoa entra.
  useEffect(() => void import("./Call"), []);

  const join = () => {
    if (!roomId) return;
    unlockAudio();
    joinCall(roomId);
    void navigate({ to: "/sala/$roomId", params: { roomId }, replace: true });
  };

  const people = room?.people ?? [];
  return (
    <div className="flex h-dvh flex-col bg-canvas">
      <TopLine />
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        <main className="flex min-h-0 flex-col gap-3 p-3">
          <div className="grid min-h-0 flex-1 overflow-y-auto border border-line bg-fill p-2">
            {people.length ? <Tiles people={people} /> : !waiting && <Waiting event={soon} room={!!roomId} />}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="mr-auto min-w-0 leading-snug">
              <h1 className="text-[15px] font-bold wrap-anywhere">{room?.title ?? "biip.club"}</h1>
              <p className="text-[11px] text-mute">
                <Pipes>
                  {room?.live && <b className="text-live">ao vivo</b>}
                  {room && <span>{plural(room.count, "pessoa", "pessoas")} na sala</span>}
                  {soon && <span>{whenOf(soon)}</span>}
                  {soon && (
                    <a href={googleCalendarUrl(soon)} target="_blank" rel="noreferrer" className="underline">
                      colocar na agenda
                    </a>
                  )}
                  {!room && <span>a comunidade de quem vende online</span>}
                </Pipes>
              </p>
            </div>
            {step && (
              <PixelButton tone="wine" onClick={() => setClosed(null)}>
                Entrar na call
              </PixelButton>
            )}
          </div>
        </main>
        <aside className="flex min-h-0 flex-col border-l border-line max-lg:hidden">
          <h2 className="border-b border-line px-3 py-2 text-[13px] font-bold">Chat</h2>
          <p className="px-3 py-3 text-[12px] text-mute">A conversa aparece aqui quando você entrar.</p>
        </aside>
      </div>
      {showing && (
        <PixelDialog title="Entrar na call" width={step === "login" ? 400 : 520} onClose={() => setClosed(step)}>
          <div ref={body} className="overflow-y-auto px-4 pb-5">
            {step === "login" ? (
              <>
                <p className="pb-4 text-[12px] text-mute">A comunidade de quem vende online. Toda semana, ao vivo e de graça.</p>
                <LoginSteps />
              </>
            ) : (
              <DeviceStep me={me!} onJoin={join} />
            )}
          </div>
        </PixelDialog>
      )}
      <Notes />
    </div>
  );
}

function Tiles({ people }: { people: PublicUser[] }) {
  return (
    <ul className="grid auto-rows-[minmax(130px,1fr)] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
      {people.slice(0, TILES).map((p) => (
        <li
          key={p.id}
          className="relative grid place-items-center border border-line pt-6"
          style={{ background: `color-mix(in srgb, ${CLAY[p.clay]} 26%, var(--well))` }}
        >
          <Avatar user={p} size="xl" />
          <span className="absolute top-1.5 left-1.5 max-w-[calc(100%-12px)] truncate bg-canvas px-2 py-0.5 text-[12px]">{p.name}</span>
        </li>
      ))}
    </ul>
  );
}

/** O palco sem ninguém: o convite pra chegar primeiro e quanto falta pro evento. */
function Waiting({ event, room }: { event?: ConnectEvent; room: boolean }) {
  const now = useNow(1000).getTime();
  return (
    <div className="grid content-center justify-items-center gap-1 text-center text-[14px]">
      <p>{room ? "Ninguém na sala ainda. Você chega primeiro." : "Nenhum evento marcado por enquanto."}</p>
      {event && <p className="text-[12px] text-mute">O evento começa em {leftUntil(event.startsAt, now)}, mas a sala já está aberta.</p>}
    </div>
  );
}

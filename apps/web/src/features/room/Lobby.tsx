import { CalendarPlus, VideoCamera } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { ConnectEvent, PublicUser } from "@connect/shared";
import { Avatar, AvatarStack } from "../../components/Avatar";
import { CLAY } from "../../components/clay";
import { useNow } from "../../components/Clock";
import { Biipo } from "../../components/Biipo";
import { ChatAurora } from "../../components/ChatAurora";
import { Shell } from "../../app/Shell";
import { Modal } from "../../components/Modal";
import { unlockAudio } from "../../lib/audio";
import { googleCalendarUrl } from "../../lib/calendar";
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
  // Só abre no clique em "Entrar na call": quem está só olhando não precisa de conta nem de câmera.
  const [open, setOpen] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const showing = open && step !== null;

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
  const lead = people[0];
  return (
    <Shell title={room?.title ?? "Ao vivo"}>
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="@container relative grid content-start gap-3">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[24px] bg-(--live-stage) text-(--live-text) shadow-lift sm:aspect-video md:min-h-[480px] md:w-full">
            {people.length ? <Tiles people={people} /> : !waiting && <Waiting event={soon} room={!!roomId} />}
            {room?.live && (
              <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-signal-stop px-2.5 py-1 text-[11.5px] font-bold tracking-wide text-white uppercase sm:top-4 sm:left-4">
                <i className="size-1.5 rounded-full bg-white" /> ao vivo
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 rounded-[20px] bg-(--live-overlay) p-3 text-(--live-text) shadow-(--live-shadow) ring-1 ring-(--live-line) backdrop-blur-md sm:gap-4 sm:p-4 @max-[619px]:flex-wrap @min-[620px]:absolute @min-[620px]:inset-x-4 @min-[620px]:bottom-4">
            {lead ? (
              <Avatar user={lead} size="lg" className="max-sm:hidden" />
            ) : (
              <img src="/biipo/logo-180.png" alt="" className="size-[52px] shrink-0 rounded-full bg-(--live-hover) p-2 max-sm:hidden" />
            )}
            <div className="grid min-w-0 flex-1 gap-1">
              <h1 className="truncate text-[16px] font-semibold sm:text-[18px]">{room?.title ?? "biip club"}</h1>
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-(--live-mute)">
                {people.length > 0 && (
                  <span className="flex items-center gap-2 tabular">
                    <AvatarStack people={people} max={4} size="xs" ring="ring-(--live-panel)" />
                    {room!.count} na call
                  </span>
                )}
                {room && !people.length && <span>sala vazia</span>}
                {soon && <span>{whenOf(soon)}</span>}
                {soon && (
                  <a
                    href={googleCalendarUrl(soon)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 font-medium hover:text-(--live-text)"
                  >
                    <CalendarPlus className="size-4" /> colocar na agenda
                  </a>
                )}
                {!room && <span>a comunidade de quem vende online</span>}
              </div>
            </div>
            {step && (
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="flex h-10 shrink-0 press items-center justify-center gap-2 rounded-full bg-signal px-4 text-[14px] font-semibold text-signal-ink hover:brightness-105 @max-[619px]:w-full"
              >
                <VideoCamera weight="fill" className="size-4" /> Entrar na call
              </button>
            )}
          </div>
        </div>
        <aside className="relative flex min-h-0 flex-col overflow-hidden rounded-[22px] bg-card ring-[1.5px] ring-line-strong max-lg:hidden">
          <ChatAurora beat={0} stir={0} className="h-[280px]" />
          <h2 className="relative flex h-14 shrink-0 items-center border-b border-line px-4 text-[16px] font-semibold">Chat</h2>
          <div className="relative grid flex-1 content-center justify-items-center gap-3 px-8 text-center">
            <Biipo is="phone" className="h-20 w-auto" />
            <p className="text-[14px] text-mute">A conversa aparece aqui quando você entrar.</p>
          </div>
        </aside>
      </section>
      {showing && (
        <Modal title="Entrar na call" width={step === "login" ? 440 : 560} onClose={() => setOpen(false)}>
          <div ref={body} className="overflow-y-auto px-6 pb-6">
            {step === "login" ? <LoginSteps /> : <DeviceStep me={me!} onJoin={join} />}
          </div>
        </Modal>
      )}
    </Shell>
  );
}

function Tiles({ people }: { people: PublicUser[] }) {
  return (
    <ul className="absolute inset-0 grid auto-rows-[minmax(110px,1fr)] grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2 overflow-hidden p-2 pt-12 @min-[620px]:pb-[112px]">
      {people.slice(0, TILES).map((p) => (
        <li
          key={p.id}
          className="relative grid place-items-center overflow-hidden rounded-[18px] ring-1 ring-(--live-line) ring-inset"
          style={{ background: `color-mix(in srgb, ${CLAY[p.clay]} 26%, var(--live-stage))` }}
        >
          <Avatar user={p} size="xl" />
          <span className="absolute top-2.5 left-3 max-w-[calc(100%-24px)] truncate text-[13px] font-semibold">{p.name}</span>
        </li>
      ))}
    </ul>
  );
}

/** O palco sem ninguém: o convite pra chegar primeiro e quanto falta pro evento. */
function Waiting({ event, room }: { event?: ConnectEvent; room: boolean }) {
  const now = useNow(1000).getTime();
  return (
    <div className="absolute inset-0 grid place-items-center p-6 @min-[620px]:pb-[124px]">
      <div className="grid justify-items-center gap-3 text-center">
        <Biipo is="waving" className="h-20 w-auto sm:h-28" />
        <b className="display text-[20px] font-semibold sm:text-[24px]">
          {room ? "Ninguém na sala ainda" : "Nenhum evento marcado por enquanto"}
        </b>
        {room && (
          <p className="max-w-[40ch] text-[13.5px] text-(--live-mute)">
            {event ? `O evento começa em ${leftUntil(event.startsAt, now)}, mas a sala já está aberta.` : "Você chega primeiro."}
          </p>
        )}
      </div>
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock as Clock3 } from "@phosphor-icons/react";
import type { ConnectEvent, RoomSummary } from "@connect/shared";
import { time, weekdayOf } from "../lib/format";
import { eventsQuery, roomsQuery } from "../lib/queries";
import { AvatarStack } from "../components/Avatar";
import { useNow } from "../components/Clock";
import { Href, useGo } from "../components/Href";

export function until(at: string | Date, now: number) {
  const s = Math.max(0, Math.floor((new Date(at).getTime() - now) / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}min`;
  return `${Math.max(1, m)}min`;
}

function useNowAndNext() {
  const rooms = useQuery(roomsQuery).data ?? [];
  const events = useQuery(eventsQuery).data ?? [];
  const now = useNow(30_000).getTime();
  const live = rooms
    .filter((r) => r.live)
    .sort((a, b) => (b.kind === "tersaas" ? 1 : 0) - (a.kind === "tersaas" ? 1 : 0) || b.count - a.count);
  const next = events.filter((e) => Date.parse(e.startsAt) > now).sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  return { live: live[0] ?? null, rooms: live, next: next[0] ?? null, upcoming: next, now };
}

function LiveIdle({ room, compact }: { room: RoomSummary; compact: boolean }) {
  const go = useGo();
  return (
    <button onClick={() => go(`/sala/${room.id}`)} className="flex h-9 items-center gap-2.5 px-3.5">
      <i className="live-dot size-2 shrink-0" />
      {compact ? (
        <span className="text-[12.5px] font-medium">ao vivo</span>
      ) : (
        <span className="max-w-[220px] truncate text-[13px] font-medium">{room.title}</span>
      )}
      <span className="flex items-center gap-1 text-[12px] text-chrome-mute tabular">{compact ? room.count : `${room.count} na sala`}</span>
    </button>
  );
}

function NextIdle({ event, now, compact }: { event: ConnectEvent; now: number; compact: boolean }) {
  return (
    <div className="flex h-9 items-center gap-2 px-3.5">
      <Clock3 className="size-[15px] text-chrome-mute" />
      {!compact && <span className="max-w-[200px] truncate text-[13px] font-medium">{event.title}</span>}
      <span className="text-[12px] text-accent-ink tabular">em {until(event.startsAt, now)}</span>
    </div>
  );
}

export function IslandIdle({ compact = false }: { compact?: boolean }) {
  const { live, next, now } = useNowAndNext();
  if (live) return <LiveIdle room={live} compact={compact} />;
  if (next) return <NextIdle event={next} now={now} compact={compact} />;
  return <div className="flex h-9 items-center px-4 text-[13px] text-chrome-mute">{compact ? "livre" : "nada marcado"}</div>;
}

export function IslandPeek() {
  const { live, next, upcoming, now } = useNowAndNext();
  return (
    <div className="grid w-[380px] gap-3 p-4">
      {live && (
        <div className="grid gap-3">
          <div className="flex items-center gap-2 text-[11.5px] font-medium text-signal-live">
            <i className="live-dot size-1.5" /> ao vivo agora
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="grid min-w-0 gap-2">
              <b className="truncate text-[16px] font-semibold">{live.title}</b>
              <AvatarStack people={live.people} max={5} size="xs" ring="ring-chrome-fill" />
            </div>
            <Href
              href={`/sala/${live.id}`}
              className="flex h-9 shrink-0 press items-center gap-1.5 rounded-full bg-signal-live px-4 text-[13px] font-semibold text-black"
            >
              entrar <ArrowRight className="size-4" />
            </Href>
          </div>
        </div>
      )}
      {live && upcoming.length > 0 && <hr className="border-chrome-line" />}
      {!live && next && (
        <div className="grid gap-3">
          <span className="text-[11.5px] font-medium text-chrome-mute">a seguir · em {until(next.startsAt, now)}</span>
          <div className="flex items-end justify-between gap-3">
            <div className="grid min-w-0 gap-1">
              <b className="truncate text-[16px] font-semibold">{next.title}</b>
              <span className="text-[12.5px] text-chrome-mute">
                {weekdayOf(next.startsAt)}, {time(next.startsAt)}
              </span>
            </div>
          </div>
        </div>
      )}
      {upcoming.slice(live ? 0 : 1, live ? 2 : 3).map((e) => (
        <div key={e.id} className="flex items-center justify-between gap-3 text-[12.5px]">
          <span className="truncate text-chrome-text/85">{e.title}</span>
          <span className="shrink-0 text-chrome-mute tabular">
            {weekdayOf(e.startsAt)} {time(e.startsAt)}
          </span>
        </div>
      ))}
    </div>
  );
}

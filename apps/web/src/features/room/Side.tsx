import { motion } from "motion/react";
import {
  ArrowUpRight,
  Microphone as Mic,
  MicrophoneSlash as MicOff,
  VideoCamera as Video,
  VideoCameraSlash as VideoOff,
} from "@phosphor-icons/react";
import { badgeInfo, subMonths, type Badge, type ClientMessage, type Peer, type RoomState } from "@connect/shared";
import { SubBadge, DevTag } from "../../components/SubBadge";
import { Avatar } from "../../components/Avatar";
import { ProjectShot } from "../../components/ProjectShot";
import { StarButton } from "../../components/StarButton";
import { Queues } from "./Queues";

export function Badges({ badges, className = "" }: { badges?: Badge[]; className?: string }) {
  if (!badges?.length) return null;
  return (
    <span className={`inline-flex gap-0.5 ${className}`}>
      {badges.map((b) => (
        <span key={b} title={badgeInfo(b).says} aria-label={badgeInfo(b).says} className="cursor-default text-[11px]">
          {subMonths(b) ? (
            <SubBadge months={subMonths(b)!} size={12} />
          ) : b === "dev" ? (
            <DevTag size={13} />
          ) : b === "verified" ? null : (
            badgeInfo(b).emoji
          )}
        </span>
      ))}
    </span>
  );
}

export function People({ peers, self }: { peers: Peer[]; self: string | null }) {
  const row = (p: Peer) => (
    <motion.li layout key={p.id} className="flex items-center gap-3 rounded-[14px] px-2 py-2 hover:bg-fill">
      <Avatar user={p.user} size="sm" />
      <span className="grid min-w-0 flex-1 leading-tight">
        <b className="truncate text-[13.5px] font-medium">
          {p.user.name}
          {p.id === self && <span className="font-normal text-mute"> · você</span>}
        </b>
        <span className="truncate text-[11.5px] text-mute">{p.user.bio || `@${p.user.handle}`}</span>
      </span>
      <span className="flex items-center gap-1.5 text-mute">
        {p.mic ? <Mic className="size-3.5" /> : <MicOff className="size-3.5 text-danger" />}
        {p.cam ? <Video className="size-3.5" /> : <VideoOff className="size-3.5" />}
      </span>
    </motion.li>
  );
  return (
    <div className="h-full overflow-y-auto px-2 pb-3">
      <p className="px-2 pt-2 pb-1 text-[12px] text-faint">{peers.length} na sala</p>
      <ul>{peers.map(row)}</ul>
    </div>
  );
}

export function StagePanel({
  state,
  peers,
  host,
  send,
}: {
  state: RoomState;
  peers: Peer[];
  host: boolean;
  send: (m: ClientMessage) => void;
}) {
  const p = state.presentation;
  return (
    <div className="grid h-full content-start gap-5 overflow-y-auto p-4">
      {p && (
        <div className="grid gap-3">
          <span className="text-[12px] text-faint">No palco agora</span>
          <div className="flex items-center gap-3">
            <Avatar user={p.presenter} size="md" />
            <span className="grid leading-tight">
              <b className="text-[15px] font-semibold">{p.presenter.name}</b>
              <span className="text-[12px] text-mute">{p.presenter.bio}</span>
            </span>
          </div>
          {p.project && (
            <div className="grid gap-3 rounded-[20px] bg-fill p-3">
              <ProjectShot project={p.project} />
              <div className="grid gap-0.5 px-1">
                <b className="text-[15px] font-semibold">{p.project.name}</b>
                <p className="text-[13px] text-mute">{p.project.tagline}</p>
              </div>
              <div className="flex gap-2">
                <StarButton project={p.project} size="sm" />
                <a
                  href={p.project.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-8 press items-center gap-1 rounded-full bg-card px-3.5 text-[12.5px] font-medium"
                >
                  abrir <ArrowUpRight className="size-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>
      )}
      <Queues state={state} peers={peers} host={host} send={send} />
    </div>
  );
}

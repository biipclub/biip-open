import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import {
  HandPalm as Hand,
  MicrophoneSlash as MicOff,
  DotsThreeVertical as MoreVertical,
  PushPin as Pin,
  PushPinSlash as PinOff,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { Peer } from "@connect/shared";
import { playOut } from "../../lib/audio";
import { usePrefs } from "../../lib/prefs";
import { SPEAKING, useLevel } from "../../lib/level";
import { Avatar } from "../../components/Avatar";
import { HostTag } from "../../components/SubBadge";
import { HOST_GREEN } from "../../components/AvatarFrame";
import { CLAY } from "../../components/clay";
import { still } from "../../components/motion";
import { usePulled, type MediaState, type Puller, type Quality } from "./media";

export function useHeld(on: boolean, ms = 650) {
  const [held, setHeld] = useState(on);
  useEffect(() => {
    if (on) return setHeld(true);
    const t = setTimeout(() => setHeld(false), ms);
    return () => clearTimeout(t);
  }, [on, ms]);
  return held;
}

function useSpeaking(peer: Peer, media: Puller | null, local: MediaState | null, isSelf: boolean) {
  const remoteMic = usePulled(media, isSelf || !peer.mic ? undefined : peer.tracks.mic, null);
  return useLevel(isSelf ? (local?.mic ? local.micTrack : null) : remoteMic);
}

function Video({
  track,
  peer,
  mirror = false,
  fit = "cover",
}: {
  track: MediaStreamTrack;
  peer?: string;
  mirror?: boolean;
  fit?: "cover" | "contain";
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = new MediaStream([track]);
  }, [track]);
  return (
    <video
      ref={ref}
      data-peer={peer}
      autoPlay
      playsInline
      muted
      className={`absolute inset-0 h-full w-full rounded-[inherit] ${fit === "contain" ? "object-contain" : "object-cover"} ${mirror ? "-scale-x-100" : ""}`}
    />
  );
}

function PeerAudio({ peer, media, onSpeak }: { peer: Peer; media: Puller | null; onSpeak?: (id: string) => void }) {
  const track = usePulled(media, peer.tracks.mic, null);
  const { speaker } = usePrefs();
  const ref = useRef<HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }>(null);
  // Já puxamos o áudio de todos (mesmo fora da página), então aqui dá pra detectar quem fala e avisar o Call.
  const speaking = useHeld(useLevel(track) > SPEAKING);
  useEffect(() => {
    const el = ref.current;
    if (el && track) return playOut(el, track);
  }, [track]);
  useEffect(() => {
    ref.current?.setSinkId?.(speaker ?? "").catch(() => {});
  }, [speaker]);
  useEffect(() => {
    if (!speaking || !onSpeak) return;
    onSpeak(peer.id);
    const iv = setInterval(() => onSpeak(peer.id), 2000);
    return () => clearInterval(iv);
  }, [speaking, peer.id, onSpeak]);
  return <audio ref={ref} data-peer={peer.id} autoPlay />;
}

export function Speakers({
  peers,
  self,
  media,
  onSpeak,
}: {
  peers: Peer[];
  self: string | null;
  media: Puller | null;
  onSpeak?: (id: string) => void;
}) {
  return peers.filter((p) => p.id !== self && p.mic).map((p) => <PeerAudio key={p.id} peer={p} media={media} onSpeak={onSpeak} />);
}

interface Props {
  peer: Peer;
  media: Puller | null;
  local: MediaState | null;
  isSelf: boolean;
  quality: Quality;
  spotlit?: boolean;
  pinned?: boolean;
  onPin?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export function Tile({ peer, media, local, isSelf, quality, spotlit = false, pinned = false, onPin, className = "", style }: Props) {
  const remoteCam = usePulled(media, isSelf || !peer.cam ? undefined : peer.tracks.cam, quality);
  const level = useSpeaking(peer, media, local, isSelf);
  const cam = isSelf ? (local?.cam ? local.camTrack : null) : remoteCam;
  const speaking = useHeld(level > SPEAKING && peer.mic);
  const clay = CLAY[peer.user.clay];
  const voice = useSpring(0, { stiffness: 220, damping: 24 });
  useEffect(() => voice.set(peer.mic && !still() ? Math.min(1, level) : 0), [level, peer.mic, voice]);
  const halo = useTransform(voice, [0, 1], [0.9, 1.32]);
  const glow = useTransform(voice, [0, 0.12, 1], [0, 0.28, 0.55]);
  const bob = useTransform(voice, [0, 1], [1, 1.06]);
  const name = isSelf ? "Você" : peer.user.name;
  const host = peer.user.role === "host";

  return (
    <motion.div
      layout
      layoutId={`tile-${peer.id}`}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      data-speaking={speaking || undefined}
      className={`group relative isolate overflow-hidden bg-chrome-fill pixel-frame ${className}`}
      style={style}
    >
      {cam ? (
        <Video track={cam} peer={peer.id} mirror={isSelf} />
      ) : (
        <div
          className="absolute inset-0 grid place-items-center pt-6"
          style={{ background: `color-mix(in srgb, ${clay} 26%, var(--well))` }}
        >
          <div className="relative grid">
            <motion.span
              className="absolute inset-0 rounded-full will-change-transform"
              style={{ background: clay, scale: halo, opacity: glow }}
            />
            <motion.span className="relative grid will-change-transform" style={{ scale: bob }}>
              <Avatar user={peer.user} size={spotlit ? "xxl" : "xl"} />
            </motion.span>
          </div>
        </div>
      )}

      <motion.span
        className="pointer-events-none absolute inset-0"
        initial={false}
        animate={{
          boxShadow: speaking ? "inset 0 0 0 3px #d99a00" : host ? `inset 0 0 0 3px ${HOST_GREEN}` : "inset 0 0 0 0px rgba(217,154,0,0)",
        }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      />

      <div className={`absolute top-1.5 left-1.5 flex items-center gap-1.5 ${pinned ? "right-12" : "right-1.5"}`}>
        <span className={`flex min-w-0 items-center gap-2 bg-canvas py-0.5 pr-2 text-[12px] text-text ${peer.mic ? "pl-2" : "pl-0.5"}`}>
          {!peer.mic && (
            <span className="grid size-5 shrink-0 place-items-center bg-signal-stop text-white">
              <MicOff className="size-3.5" />
            </span>
          )}
          <span className="grid min-w-0 leading-tight">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate">{name}</span>
              {host && <HostTag size={18} />}
            </span>
            {peer.status && <span className="truncate text-[11px] text-mute">{peer.status}</span>}
          </span>
        </span>
        {peer.sharing && <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-black">tela</span>}
      </div>

      {onPin && (
        <button
          onClick={onPin}
          aria-label={spotlit ? "tirar do palco" : "fixar no palco"}
          className="absolute right-1.5 bottom-1.5 grid size-8 place-items-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
        >
          {spotlit ? <PinOff className="size-4" /> : <MoreVertical className="size-4" />}
        </button>
      )}

      {pinned && (
        <span
          title="fixado pela moderação"
          className="absolute top-3 right-3 grid size-7 place-items-center rounded-full bg-black/45 text-white"
        >
          <Pin weight="fill" className="size-3.5" />
        </span>
      )}

      <AnimatePresence>
        {peer.hand !== null && (
          <motion.span
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: [0, -14, 10, -6, 0] }}
            exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 14 }}
            className="absolute bottom-1.5 left-1.5 grid size-9 place-items-center rounded-full bg-accent text-black"
          >
            <Hand className="size-[18px]" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function ScreenTile({
  peer,
  media,
  local,
  isSelf,
}: {
  peer: Peer;
  media: Puller | null;
  local: MediaState | null;
  isSelf: boolean;
}) {
  const remote = usePulled(media, isSelf ? undefined : peer.tracks.screen, null);
  const track = isSelf ? local?.screenTrack : remote;
  return (
    <div className="relative h-full w-full overflow-hidden bg-chrome pixel-frame">
      {track ? (
        <Video track={track} fit="contain" />
      ) : (
        <div className="grid h-full place-items-center text-[13px] text-mute">
          {isSelf ? "Compartilhando sua tela" : `A tela de ${peer.user.name.split(" ")[0]} chega já já…`}
        </div>
      )}
      <span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1 text-[12px] font-semibold text-black">
        tela de {isSelf ? "você" : peer.user.name.split(" ")[0]}
      </span>
    </div>
  );
}

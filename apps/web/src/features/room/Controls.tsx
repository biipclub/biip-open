import { motion } from "motion/react";
import {
  GearSix,
  HandPalm as Hand,
  Microphone as Mic,
  MicrophoneSlash as MicOff,
  Screencast as MonitorUp,
  PhoneX as PhoneOff,
  Smiley as Smile,
  VideoCamera as Video,
  VideoCameraSlash as VideoOff,
  type Icon as Glyph,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Limiter, REACT_LIMIT, REACTIONS, type ClientMessage, type Reaction } from "@connect/shared";
import { notify } from "../../components/Island";

const KEY = "relative grid size-10 shrink-0 place-items-center rounded-full transition-colors sm:size-11";
const ON = "text-chrome-text/80 hover:bg-chrome-hover hover:text-chrome-text";
const HOT = "bg-accent text-on-accent";
const OFF = "bg-signal-stop/15 text-signal-stop ring-1 ring-inset ring-signal-stop/35 hover:bg-signal-stop/25";

// Mesmo limite do servidor: aqui só pra avisar em vez de a reação sumir calada.
const reacts = new Limiter(REACT_LIMIT);
let warned = 0;
function react(send: (m: ClientMessage) => void, reaction: Reaction) {
  const now = Date.now();
  if (reacts.take("me", now)) return send({ t: "react", reaction });
  if (now - warned > REACT_LIMIT.ms) {
    warned = now;
    notify("Calma! Dá pra mandar 3 reações a cada 5 segundos.", "warn");
  }
}
import { useLevel } from "../../lib/level";
import { setPrefs, usePrefs } from "../../lib/prefs";
import { deviceLabel, useDevices } from "../../lib/devices";
import { Biipo } from "../../components/Biipo";
import { Kbd, Select } from "../../components/Field";
import { Popover } from "../../components/Menu";
import type { MediaState } from "./media";
import { RaiseHand, type Places } from "./RaiseHand";

interface Props {
  local: MediaState | null;
  places: Places;
  onMic: () => void;
  onCam: () => void;
  onShare: () => void;
  onLeave: () => void;
  onDevice: (kind: "mic" | "cam", deviceId: string | null) => void;
  send: (m: ClientMessage) => void;
}

function Round({
  icon: Icon,
  label,
  alert,
  hot,
  k,
  onClick,
  className = "",
}: {
  icon: Glyph;
  label: string;
  alert?: boolean;
  hot?: boolean;
  k?: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.88 }}
      transition={{ type: "spring", stiffness: 500, damping: 26 }}
      onClick={onClick}
      aria-label={label}
      aria-pressed={hot}
      title={k ? `${label} (${k})` : label}
      className={`${KEY} ${alert ? OFF : hot ? HOT : ON} ${className}`}
    >
      <Icon className="size-[19px]" />
    </motion.button>
  );
}

/** O próprio botão de mic se enche de verde com o nível da voz — confirmação viva de que o microfone capta. */
function MicButton({ on, track, onClick }: { on: boolean; track: MediaStreamTrack | null; onClick: () => void }) {
  const level = useLevel(on ? track : null);
  const label = on ? "mutar" : "falar";
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.88 }}
      transition={{ type: "spring", stiffness: 500, damping: 26 }}
      onClick={onClick}
      aria-label={label}
      aria-pressed={on}
      title={`${label} (M)`}
      className={`${KEY} ${on ? ON : OFF}`}
    >
      {on ? (
        <span className="relative size-[19px]">
          <Mic className="absolute inset-0 size-[19px]" />
          <span
            aria-hidden
            className="absolute inset-0 overflow-hidden transition-[clip-path] duration-100 ease-linear"
            style={{ clipPath: `inset(${Math.round((1 - Math.min(1, level * 1.25)) * 100)}% 0 0 0)` }}
          >
            <Mic weight="fill" className="size-[19px] text-[#4ade80]" />
          </span>
        </span>
      ) : (
        <MicOff className="size-[19px]" />
      )}
    </motion.button>
  );
}

function ReactionPicker({ send }: { send: (m: ClientMessage) => void }) {
  return (
    <Popover
      align="center"
      side="top"
      className="w-[min(360px,92vw)] p-2"
      trigger={({ toggle, open }) => <Round icon={Smile} label="reagir" hot={open} onClick={toggle} />}
    >
      {(close) => (
        <div className="grid grid-cols-4 gap-1">
          {REACTIONS.map((r) => (
            <button
              key={r.id}
              onClick={() => {
                react(send, r.id as Reaction);
                close();
              }}
              className="group relative grid justify-items-center gap-1 rounded-[16px] p-2 transition-colors hover:bg-fill"
            >
              <Biipo
                is={r.id}
                className="h-12 w-auto transition-transform duration-300 ease-out-quint group-hover:-translate-y-1 group-hover:scale-110"
              />
              <span className="text-[11.5px] font-medium">{r.says}</span>
              <Kbd className="absolute top-1 right-1 h-4 min-w-4 text-[10px]">{r.key}</Kbd>
            </button>
          ))}
        </div>
      )}
    </Popover>
  );
}

const canPickSpeaker = typeof HTMLMediaElement !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;

function DeviceMenu({ onDevice }: { onDevice: Props["onDevice"] }) {
  const devices = useDevices();
  const prefs = usePrefs();
  const pick = (kind: "mic" | "cam" | "speaker", list: MediaDeviceInfo[], noun: string, fallback: string) => (
    <label className="grid gap-1.5 text-[12.5px] text-mute">
      {noun}
      <Select
        value={prefs[kind] ?? ""}
        onChange={(e) => {
          const id = e.target.value || null;
          if (kind === "speaker") setPrefs({ speaker: id });
          else onDevice(kind, id);
        }}
      >
        <option value="">{fallback}</option>
        {list.map((d, i) => (
          <option key={d.deviceId} value={d.deviceId}>
            {deviceLabel(d, i, noun.toLowerCase())}
          </option>
        ))}
      </Select>
    </label>
  );
  return (
    <Popover
      align="center"
      side="top"
      className="w-[min(320px,92vw)] p-3"
      trigger={({ toggle, open }) => <Round icon={GearSix} label="microfone e câmera" hot={open} onClick={toggle} />}
    >
      {() => (
        <div className="grid gap-3">
          {pick("mic", devices.mics, "Microfone", "Microfone padrão")}
          {pick("cam", devices.cams, "Câmera", "Câmera padrão")}
          {canPickSpeaker && devices.speakers.length > 0 && pick("speaker", devices.speakers, "Alto-falante", "Alto-falante padrão")}
        </div>
      )}
    </Popover>
  );
}

export function Controls({ local, places, onMic, onCam, onShare, onLeave, onDevice, send }: Props) {
  const [raising, setRaising] = useState(false);
  const queued = places.ask !== null || places.present !== null;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "m") onMic();
      else if (k === "v") onCam();
      else if (k === "h") setRaising(true);
      else {
        const r = REACTIONS.find((x) => x.key === k);
        if (r) react(send, r.id);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onMic, onCam, send]);

  return (
    <div className="flex items-center gap-1 rounded-full bg-chrome p-1.5 shadow-[0_0_0_1.5px_var(--line-strong)] sm:gap-1.5">
      <span className="flex gap-1 rounded-full bg-chrome-hover/70 p-1">
        <MicButton on={!!local?.mic} track={local?.micTrack ?? null} onClick={onMic} />
        <Round
          icon={local?.cam ? Video : VideoOff}
          label={local?.cam ? "desligar câmera" : "ligar câmera"}
          alert={!local?.cam}
          k="V"
          onClick={onCam}
        />
      </span>
      <i aria-hidden="true" className="mx-0.5 h-6 w-px bg-line-strong @max-[520px]:hidden" />
      <DeviceMenu onDevice={onDevice} />
      <ReactionPicker send={send} />
      <Round
        icon={MonitorUp}
        label={local?.sharing ? "parar de compartilhar" : "compartilhar tela"}
        hot={local?.sharing}
        onClick={onShare}
        className="max-sm:hidden"
      />
      <Round
        icon={Hand}
        label={queued ? "ver seu lugar na fila" : "perguntar ou apresentar"}
        hot={queued}
        k="H"
        onClick={() => setRaising(true)}
      />
      {raising && <RaiseHand places={places} send={send} onClose={() => setRaising(false)} />}
      <i aria-hidden="true" className="mx-0.5 h-6 w-px bg-line-strong @max-[520px]:hidden" />
      <motion.button
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.92 }}
        onClick={onLeave}
        aria-label="sair da sala"
        title="sair da sala"
        className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-signal-stop px-3 text-[14px] font-semibold text-white hover:brightness-105 sm:h-11 sm:px-4"
      >
        <PhoneOff weight="fill" className="size-[18px]" />
        <span className="@max-[520px]:hidden">Sair</span>
      </motion.button>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from "react";
import { MusicNotes, Pause, Play, Sparkle, UploadSimple } from "@phosphor-icons/react";
import { FX, PADS, SCENES, TRACKS, type ClientMessage, type PadId, type RoomState } from "@connect/shared";
import { MusicPlayer, playPad, setPadVolume } from "../../lib/deck";
import { api } from "../../lib/api";
import { notify } from "../../components/Island";

/** Toca o deck neste navegador (música de fundo + pads que a moderação está segurando). `on` = este lugar tem som. */
export function useDeckSound(state: RoomState | null, pads: Record<string, number>, on: boolean) {
  const player = useMemo(() => new MusicPlayer(), []);
  useEffect(() => () => player.stop(), [player]);
  useEffect(() => player.apply(on ? (state?.music ?? null) : null), [player, on, state?.music]);
  useEffect(() => setPadVolume(state?.padVolume ?? 0.8), [state?.padVolume]);

  const playing = useRef(new Map<string, () => void>());
  useEffect(() => {
    const now = playing.current;
    const held = on ? pads : {};
    for (const [id, stop] of now) if (!(id in held)) (stop(), now.delete(id));
    for (const id of Object.keys(held)) if (!now.has(id)) now.set(id, playPad(id as PadId));
  }, [pads, on]);
  useEffect(() => {
    const now = playing.current;
    return () => {
      for (const stop of now.values()) stop();
      now.clear();
    };
  }, []);
}

/** Fader vertical que manda o valor pra sala no máximo a cada 120ms (e o final ao soltar). */
function Fader({ label, value, onSet, color }: { label: string; value: number; onSet: (v: number) => void; color: string }) {
  const [local, setLocal] = useState(value);
  const dragging = useRef(false);
  const last = useRef(0);
  useEffect(() => {
    if (!dragging.current) setLocal(value);
  }, [value]);
  const push = (v: number, force = false) => {
    setLocal(v);
    const now = Date.now();
    if (force || now - last.current > 120) {
      last.current = now;
      onSet(v);
    }
  };
  return (
    <label className="grid justify-items-center gap-2">
      <span className="text-[11px] font-semibold text-chrome-mute tabular">{Math.round(local * 100)}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={local}
        aria-label={`volume ${label}`}
        onPointerDown={() => (dragging.current = true)}
        onPointerUp={(e) => {
          dragging.current = false;
          push(Number(e.currentTarget.value), true);
        }}
        onChange={(e) => push(Number(e.target.value))}
        style={{ accentColor: color }}
        className="h-36 w-7 cursor-pointer [direction:rtl] [writing-mode:vertical-lr]"
      />
      <span className="text-[11.5px] font-semibold">{label}</span>
      <i className="h-1 w-6 rounded-full" style={{ background: color }} />
    </label>
  );
}

/** Pad: segura pra tocar, solta pra parar (mouse, toque ou a tecla do pad). */
function Pad({ pad, held, send }: { pad: (typeof PADS)[number]; held: boolean; send: (m: ClientMessage) => void }) {
  const down = useRef(false);
  const press = (on: boolean) => {
    if (down.current === on) return;
    down.current = on;
    send({ t: "pad", id: pad.id, on });
  };
  useEffect(() => {
    const isKey = (e: KeyboardEvent) =>
      e.key.toLowerCase() === pad.key && !(e.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
    const kd = (e: KeyboardEvent) => isKey(e) && !e.repeat && press(true);
    const ku = (e: KeyboardEvent) => isKey(e) && press(false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    return () => {
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  });
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        press(true);
      }}
      onPointerUp={() => press(false)}
      onPointerCancel={() => press(false)}
      onContextMenu={(e) => e.preventDefault()}
      aria-pressed={held}
      className="relative grid h-[76px] touch-none content-between rounded-[12px] p-2.5 text-left transition-[transform,filter,box-shadow] duration-75 select-none active:scale-95"
      style={{
        background: pad.color,
        filter: held ? "brightness(1.15)" : "brightness(0.82)",
        boxShadow: held ? `0 0 26px ${pad.color}, inset 0 0 0 2px rgb(255 255 255 / 0.6)` : "inset 0 -6px 0 rgb(0 0 0 / 0.18)",
      }}
    >
      <span className="justify-self-end rounded-[4px] bg-black/25 px-1.5 text-[10.5px] font-bold text-white uppercase">{pad.key}</span>
      <b className="text-[12.5px] leading-tight font-bold text-black/80">{pad.label}</b>
    </button>
  );
}

/** O deck do Call Manager, estilo mesa de som: música de fundo, volumes, transições e pads. */
export function DeckPanel({
  roomId,
  state,
  pads,
  send,
}: {
  roomId: string;
  state: RoomState;
  pads: Record<string, number>;
  send: (m: ClientMessage) => void;
}) {
  const music = state.music;
  const [uploading, setUploading] = useState(false);
  const uploaded = music?.track.startsWith("upload:") ? music.track : null;
  return (
    <div className="grid gap-3 p-3 md:grid-cols-[auto_minmax(0,1fr)]">
      <div className="flex justify-center gap-4 rounded-[12px] bg-chrome-fill px-4 py-3">
        <Fader
          label="Música"
          color="#5cc8ff"
          value={music?.volume ?? 0.35}
          onSet={(volume) => send({ t: "music", volume, track: music?.track ?? "lofi", playing: music?.playing ?? false })}
        />
        <Fader label="Pads" color="#f0c35a" value={state.padVolume ?? 0.8} onSet={(volume) => send({ t: "pad:volume", volume })} />
      </div>

      <div className="grid content-start gap-3">
        <div className="grid gap-2 rounded-[12px] bg-chrome-fill p-3">
          <span className="flex items-center justify-between gap-2">
            <b className="flex items-center gap-1.5 text-[12.5px] font-semibold">
              <MusicNotes weight="fill" className="size-4 text-[#5cc8ff]" /> Música de fundo
            </b>
            <button
              onClick={() => send({ t: "music", track: music?.track ?? "lofi", playing: !music?.playing })}
              className={`flex h-8 press items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ${music?.playing ? "bg-[#5cc8ff] text-black" : "bg-chrome-hover"}`}
            >
              {music?.playing ? <Pause weight="fill" className="size-3.5" /> : <Play weight="fill" className="size-3.5" />}
              {music?.playing ? "Tocando" : "Tocar"}
            </button>
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {TRACKS.map((t) => (
              <button
                key={t.id}
                onClick={() => send({ t: "music", track: t.id, playing: true })}
                aria-pressed={music?.track === t.id}
                className={`h-8 press rounded-[8px] text-[12.5px] font-medium ${music?.track === t.id ? "bg-[#5cc8ff]/20 text-[#1f7fae] ring-1 ring-[#5cc8ff]/60 dark:text-[#5cc8ff]" : "bg-chrome-hover"}`}
              >
                {t.label}
              </button>
            ))}
            <label
              className={`col-span-2 flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[8px] text-[12.5px] font-medium ${uploaded ? "bg-[#5cc8ff]/20 text-[#1f7fae] ring-1 ring-[#5cc8ff]/60 dark:text-[#5cc8ff]" : "bg-chrome-hover"}`}
            >
              <UploadSimple className="size-3.5" /> {uploading ? "Subindo…" : uploaded ? "Sua música (trocar)" : "Subir sua música (mp3)"}
              <input
                type="file"
                accept="audio/*"
                className="sr-only"
                disabled={uploading}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setUploading(true);
                  try {
                    const { url } = await api.uploadMusic(roomId, file);
                    send({ t: "music", track: `upload:${url}`, playing: true });
                  } catch (err) {
                    notify((err as Error).message, "warn");
                  } finally {
                    setUploading(false);
                  }
                }}
              />
            </label>
          </div>
        </div>

        <div className="grid gap-2 rounded-[12px] bg-chrome-fill p-3">
          <b className="flex items-center gap-1.5 text-[12.5px] font-semibold">
            <Sparkle weight="fill" className="size-4 text-signal" /> Transições
          </b>
          <div className="grid grid-cols-3 gap-1.5">
            {FX.map((f) => (
              <button
                key={f.id}
                onClick={() => send({ t: "fx", id: f.id })}
                className="h-8 press rounded-[8px] bg-chrome-hover text-[12.5px] font-medium hover:brightness-110"
              >
                {f.label}
              </button>
            ))}
            {SCENES.map((s) => (
              <button
                key={s.id}
                onClick={() => send({ t: "scene", id: state.scene?.id === s.id ? null : s.id })}
                aria-pressed={state.scene?.id === s.id}
                className={`h-8 press rounded-[8px] text-[12.5px] font-medium ${state.scene?.id === s.id ? "bg-signal text-signal-ink" : "bg-chrome-hover"}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          {state.scene && (
            <span className="text-[11.5px] text-chrome-mute">
              Tela "{SCENES.find((s) => s.id === state.scene!.id)?.label}" no ar: clica de novo pra tirar.
            </span>
          )}
        </div>
      </div>

      <div className="grid content-start gap-2 rounded-[12px] bg-[#0d0c0b] p-3 text-white ring-1 ring-chrome-line md:col-span-2">
        <span className="flex items-center justify-between text-[12.5px] font-semibold">
          Sons{" "}
          <span className="text-[11px] font-normal text-white/55">
            segura pra tocar · teclas {PADS.map((p) => p.key.toUpperCase()).join(" ")}
          </span>
        </span>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {PADS.map((p) => (
            <Pad key={p.id} pad={p} held={p.id in pads} send={send} />
          ))}
        </div>
      </div>
    </div>
  );
}

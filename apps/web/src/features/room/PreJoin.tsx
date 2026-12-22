import { motion } from "motion/react";
import {
  ArrowLeft,
  Microphone as Mic,
  MicrophoneSlash as MicOff,
  VideoCamera as Video,
  VideoCameraSlash as VideoOff,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { RoomSummary, User } from "@connect/shared";
import { ago } from "../../lib/format";
import { setPrefs, usePrefs } from "../../lib/prefs";
import { deviceLabel, openMedia, stopStream, useDevices, type Permission } from "../../lib/devices";
import { useLevel } from "../../lib/level";
import { Avatar, AvatarStack } from "../../components/Avatar";
import { Kbd, Select } from "../../components/Field";
import { useGo } from "../../components/Href";
import { Notes } from "../../components/Island";
import { LevelBars } from "../../components/LevelBars";
import { spring } from "../../components/motion";
import { PixelButton } from "../../components/PixelButton";
import { KIND } from "../home/kinds";
import { Colosseum } from "../start/Colosseum";
import { INK, PIXEL_FONT, pixelEdge } from "../start/pixel";
import { SkyButton } from "../start/SkyButton";
import { useWeather } from "../start/useWeather";

const FRAME = `${pixelEdge("var(--plate-face)", 6)}, ${pixelEdge("var(--frame)", 10)}`;

function Toggle({
  on,
  onClick,
  icon: Icon,
  off: Off,
  label,
}: {
  on: boolean;
  onClick: () => void;
  icon: typeof Mic;
  off: typeof Mic;
  label: string;
}) {
  return (
    <PixelButton tone={on ? "cream" : "wine"} onClick={onClick} aria-pressed={on} aria-label={label} title={label} className="w-12 px-0">
      {on ? <Icon weight="fill" className="size-5" /> : <Off weight="fill" className="size-5" />}
    </PixelButton>
  );
}

export function PreJoin({ room, me, onJoin }: { room: RoomSummary | undefined; me: User; onJoin: () => void }) {
  const prefs = usePrefs();
  const devices = useDevices();
  const go = useGo();
  const { weather } = useWeather();
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<Permission | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const mic = stream?.getAudioTracks()[0] ?? null;
  const level = useLevel(prefs.micOnJoin ? mic : null);

  useEffect(() => {
    let live: MediaStream | null = null;
    let cancelled = false;
    if (!prefs.micOnJoin && !prefs.camOnJoin) {
      setStream(null);
      setError(null);
      return;
    }
    openMedia({ mic: prefs.micOnJoin ? prefs.mic : false, cam: prefs.camOnJoin ? prefs.cam : false }).then(({ stream, error }) => {
      if (cancelled) return stopStream(stream);
      live = stream;
      setStream(stream);
      setError(error);
    });
    return () => {
      cancelled = true;
      stopStream(live);
    };
  }, [prefs.mic, prefs.cam, prefs.micOnJoin, prefs.camOnJoin]);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Enter" && !(e.target as HTMLElement).closest("select") && onJoin();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onJoin]);

  const camOn = prefs.camOnJoin && !!stream?.getVideoTracks()[0];

  const kicker = room && (room.live ? "Ao vivo" : KIND[room.kind] !== room.title ? KIND[room.kind] : null);
  const names = room?.people.slice(0, 2).map((p) => p.name.split(" ")[0]);

  return (
    <main data-theme="dark" className="arena-chrome relative min-h-svh overflow-x-clip bg-[#431022] text-text">
      <div className="absolute inset-0 overflow-hidden">
        <Colosseum weather={weather} />
      </div>
      <div className="relative grid min-h-svh grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] gap-8 px-6 pt-6 pb-10 sm:px-8">
        <div className="relative z-20 flex justify-between">
          <PixelButton icon={ArrowLeft} onClick={() => go("/arena")} className="justify-self-start">
            Arena
          </PixelButton>
          <SkyButton />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
          className="mx-auto grid w-full max-w-[1080px] content-center items-stretch gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
        >
          <div
            className="relative aspect-[4/3] overflow-hidden bg-chrome sm:aspect-video lg:aspect-auto lg:min-h-[440px]"
            style={{ boxShadow: FRAME }}
          >
            {camOn ? (
              <video ref={video} autoPlay playsInline muted className="absolute inset-0 size-full -scale-x-100 object-cover" />
            ) : (
              <div className="grid h-full place-items-center pb-16">
                <div className="grid justify-items-center gap-4 px-6 text-center">
                  <Avatar user={me} size="xl" className="sm:hidden" />
                  <Avatar user={me} size="xxl" className="max-sm:hidden" />
                  <p className="max-w-[34ch] text-[15px] font-medium text-chrome-text">
                    {error === "denied"
                      ? "O navegador bloqueou a câmera. Libera no cadeado ao lado do endereço."
                      : "Câmera desligada. Você entra com o seu personagem."}
                  </p>
                </div>
              </div>
            )}
            <div className="absolute inset-x-5 bottom-5 flex items-center gap-4">
              <Toggle
                on={prefs.micOnJoin}
                onClick={() => setPrefs({ micOnJoin: !prefs.micOnJoin })}
                icon={Mic}
                off={MicOff}
                label={prefs.micOnJoin ? "entrar no mudo" : "entrar falando"}
              />
              <Toggle
                on={prefs.camOnJoin}
                onClick={() => setPrefs({ camOnJoin: !prefs.camOnJoin })}
                icon={Video}
                off={VideoOff}
                label={prefs.camOnJoin ? "entrar sem câmera" : "entrar com câmera"}
              />
              {prefs.micOnJoin && <LevelBars level={level} bars={18} onDark className="ml-auto h-4 w-28" />}
            </div>
          </div>

          <section className="skin skin-paper arena-paper grid content-center gap-6 p-6 sm:p-8" style={{ color: INK }}>
            {room ? (
              <>
                <div className="grid gap-2">
                  {(kicker || room.startedAt) && (
                    <span className="flex items-center gap-2 text-[14px] font-bold text-accent-ink">
                      {room.live && <i className="live-dot size-2.5" />} {kicker}
                      {room.startedAt && <span className="font-medium text-mute">começou {ago(room.startedAt)}</span>}
                    </span>
                  )}
                  <h1
                    className="text-[34px] leading-none font-bold break-words [font-variant-ligatures:none] sm:text-[42px]"
                    style={{ fontFamily: PIXEL_FONT }}
                  >
                    {room.title}
                  </h1>
                </div>
                <div className="flex items-center gap-3">
                  {room.people.length > 0 ? (
                    <AvatarStack people={room.people} max={5} ring="ring-canvas" />
                  ) : (
                    <Avatar user={me} size="sm" />
                  )}
                  <span className="text-[15px] font-medium">
                    {!room.people.length && "Você chega primeiro"}
                    {room.people.length > 0 && names!.join(", ")}
                    {room.people.length > 0 &&
                      (room.count > 2 ? ` e mais ${room.count - 2} já estão lá` : room.count === 1 ? " já está lá" : " já estão lá")}
                  </span>
                </div>
              </>
            ) : (
              <div className="grid gap-3">
                <div className="h-10 w-full max-w-64 animate-pulse bg-fill" />
                <div className="h-5 w-32 animate-pulse bg-fill" />
              </div>
            )}
            <div className="grid gap-3">
              <Select value={prefs.cam ?? ""} onChange={(e) => setPrefs({ cam: e.target.value || null })} aria-label="câmera">
                <option value="">Câmera padrão</option>
                {devices.cams.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {deviceLabel(d, i, "câmera")}
                  </option>
                ))}
              </Select>
              <Select value={prefs.mic ?? ""} onChange={(e) => setPrefs({ mic: e.target.value || null })} aria-label="microfone">
                <option value="">Microfone padrão</option>
                {devices.mics.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {deviceLabel(d, i, "microfone")}
                  </option>
                ))}
              </Select>
            </div>
            <PixelButton tone="wine" size="lg" onClick={onJoin} autoFocus>
              Entrar na sala
            </PixelButton>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-mute max-sm:hidden">
              <span className="flex items-center gap-1.5">
                <Kbd>M</Kbd> microfone
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>V</Kbd> câmera
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>H</Kbd> mão
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>1</Kbd> a <Kbd>8</Kbd> reações
              </span>
            </p>
          </section>
        </motion.div>
      </div>
      <Notes />
    </main>
  );
}

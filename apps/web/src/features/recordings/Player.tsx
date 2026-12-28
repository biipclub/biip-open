import { AnimatePresence, motion } from "motion/react";
import { CornersOut as Maximize, Pause, Play } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { Recording, TranscriptLine } from "@connect/shared";
import { clockTime } from "../../lib/format";
import { Avatar, AvatarStack } from "../../components/Avatar";

const SPEEDS = [1, 1.5, 2];

export function lineAt(lines: TranscriptLine[], t: number) {
  let found: TranscriptLine | null = null;
  for (const l of lines) if (l.at <= t) found = l;
  return found;
}

interface Props {
  recording: Recording;
  transcript: TranscriptLine[];
  time: number;
  onTime: (t: number) => void;
  seek: { at: number; n: number };
}

export function Player({ recording, transcript, time, onTime, seek }: Props) {
  const src = recording.videoUrl;
  const video = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const clock = useRef(time);
  clock.current = time;
  const total = recording.duration;
  const line = lineAt(transcript, time);
  const chapter = [...recording.chapters].reverse().find((c) => c.at <= time);
  const speaker = line && time - line.at < 14 ? line.who : chapter?.presenter;

  useEffect(() => {
    if (video.current) video.current.currentTime = seek.at;
    else onTime(seek.at);
  }, [seek.n]);

  useEffect(() => {
    if (src || !playing) return;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const next = Math.min(total, clock.current + ((now - last) / 1000) * speed);
      last = now;
      clock.current = next;
      onTime(next);
      if (next >= total) setPlaying(false);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [src, playing, speed]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.playbackRate = speed;
    if (playing) v.play().catch(() => setPlaying(false));
    else v.pause();
  }, [playing, speed, src]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select")) return;
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        setPlaying((p) => !p);
      }
      if (e.key === "ArrowRight") jump(Math.min(total, time + 10));
      if (e.key === "ArrowLeft") jump(Math.max(0, time - 10));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const jump = (t: number) => {
    if (video.current) video.current.currentTime = t;
    onTime(t);
  };

  const scrub = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    jump(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * total);
  };

  return (
    <div ref={frame} className="group relative overflow-hidden rounded-[22px] bg-chrome text-chrome-text">
      <div className="relative aspect-video">
        {src ? (
          <video
            ref={video}
            src={src}
            playsInline
            className="size-full object-contain"
            onTimeUpdate={(e) => onTime(e.currentTarget.currentTime)}
            onEnded={() => setPlaying(false)}
            onClick={() => setPlaying((p) => !p)}
          />
        ) : (
          <button
            className="absolute inset-0 grid place-items-center"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "pausar" : "tocar"}
          >
            <div className="dots absolute inset-0 opacity-[0.1]" />
            <AnimatePresence mode="popLayout">
              {speaker ? (
                <motion.div
                  key={speaker.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 300, damping: 26 }}
                  className="relative grid justify-items-center gap-3"
                >
                  <span className="grid rounded-full p-1.5 shadow-[0_0_0_3px_var(--color-signal)]">
                    <Avatar user={speaker} size="xxl" />
                  </span>
                  <b className="text-[15px] font-semibold">{speaker.name}</b>
                </motion.div>
              ) : (
                <motion.div
                  key="room"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="relative grid justify-items-center gap-3"
                >
                  <AvatarStack people={recording.people} max={7} size="lg" ring="ring-chrome" />
                  <span className="text-[13px] text-chrome-mute">{recording.people.length} na sala</span>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        )}

        {!src && line && time - line.at < 14 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 flex justify-center px-6">
            <AnimatePresence mode="popLayout">
              <motion.p
                key={line.at}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="max-w-[60ch] rounded-[14px] bg-black/70 px-3.5 py-2 text-center text-[14px] leading-snug"
              >
                {line.text}
              </motion.p>
            </AnimatePresence>
          </div>
        )}

        {!playing && (
          <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-chrome-fill px-3 py-1 text-[12px] text-chrome-mute">
            {src ? "vídeo" : "replay da conversa"}
          </span>
        )}
      </div>

      <div
        className={`absolute inset-x-0 bottom-0 grid gap-2 p-3 transition-opacity duration-300 ${playing ? "opacity-0 group-hover:opacity-100 focus-within:opacity-100" : ""}`}
      >
        <div
          className="relative h-5 cursor-pointer touch-none"
          onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), scrub(e))}
          onPointerMove={(e) => e.buttons && scrub(e)}
          role="slider"
          aria-label="posição"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.round(time)}
          tabIndex={0}
        >
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/15">
            <div className="h-full rounded-full bg-signal" style={{ width: `${(time / total) * 100}%` }} />
          </div>
          {recording.chapters.map((c) => (
            <i
              key={c.at}
              className="absolute top-1/2 h-2.5 w-[3px] -translate-y-1/2 rounded-full bg-chrome"
              style={{ left: `${(c.at / total) * 100}%` }}
            />
          ))}
          <i
            className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"
            style={{ left: `${(time / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "pausar" : "tocar"}
            className="grid size-10 press place-items-center rounded-full bg-white text-black"
          >
            {playing ? <Pause className="size-4" weight="fill" /> : <Play className="size-4 translate-x-px" weight="fill" />}
          </button>
          <span className="text-[12.5px] tabular">
            {clockTime(time)} <span className="text-chrome-mute">/ {clockTime(total)}</span>
          </span>
          {chapter && <span className="truncate text-[12.5px] text-chrome-mute max-sm:hidden">· {chapter.title}</span>}
          <span className="ml-auto flex items-center gap-1">
            <button
              onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
              className="h-8 press rounded-full bg-chrome-fill px-3 text-[12px] font-semibold tabular hover:bg-chrome-hover"
              aria-label="velocidade"
            >
              {String(speed).replace(".", ",")}×
            </button>
            <button
              onClick={() => frame.current?.requestFullscreen?.()}
              className="grid size-8 press place-items-center rounded-full bg-chrome-fill hover:bg-chrome-hover"
              aria-label="tela cheia"
            >
              <Maximize className="size-3.5" />
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

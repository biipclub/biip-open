import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type { Recording, TranscriptLine } from "@connect/shared";
import { clockTime } from "../../lib/format";
import { Avatar, AvatarStack } from "../../components/Avatar";
import { Pipes, TextButton } from "../../components/Hn";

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
    <div ref={frame} className="flex flex-col justify-center border border-line-strong bg-canvas">
      <div className="relative aspect-video min-h-0 bg-black text-white">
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
                  <AvatarStack people={recording.people} max={7} size="lg" ring="ring-black" />
                  <span className="text-[13px] text-white/75">{recording.people.length} na sala</span>
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        )}

        {!src && line && time - line.at < 14 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center px-6">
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

        {!playing && !src && (
          <span className="pointer-events-none absolute top-4 left-4 bg-white px-2 py-0.5 text-[11px] text-black">replay da conversa</span>
        )}
      </div>

      <div className="grid gap-1 px-2 py-1.5 text-[12px]">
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
          <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 bg-fill-hover">
            <div className="h-full rounded-full bg-signal" style={{ width: `${(time / total) * 100}%` }} />
          </div>
          {recording.chapters.map((c) => (
            <i
              key={c.at}
              className="absolute top-1/2 h-2.5 w-[3px] -translate-y-1/2 bg-text"
              style={{ left: `${(c.at / total) * 100}%` }}
            />
          ))}
          <i className="absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 bg-text" style={{ left: `${(time / total) * 100}%` }} />
        </div>
        <div>
          <Pipes>
            <TextButton onClick={() => setPlaying((p) => !p)}>{playing ? "pausar" : "tocar"}</TextButton>
            <span className="tabular">
              {clockTime(time)} / {clockTime(total)}
            </span>
            <TextButton
              onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)}
              aria-label={`velocidade: ${speed}`}
              className="tabular"
            >
              {String(speed).replace(".", ",")}×
            </TextButton>
            <TextButton onClick={() => frame.current?.requestFullscreen?.()}>tela cheia</TextButton>
          </Pipes>
          {chapter && <span className="text-mute max-sm:hidden"> | {chapter.title}</span>}
        </div>
      </div>
    </div>
  );
}

import { AnimatePresence, motion } from "motion/react";
import { CornersOut as Maximize, Pause, Play } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { Recording, TranscriptLine } from "@connect/shared";
import { clockTime } from "../../lib/format";
import { Avatar } from "../../components/Avatar";
import { Cover } from "./Cover";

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
  const [big] = useState(() => matchMedia("(min-width: 640px)").matches);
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
    <div ref={frame} className="group relative bg-[var(--sk1)] text-chrome-text pixel-frame">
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
            <Cover recording={recording} on={playing} always scale={big ? 3 : 2} sink={0.3} />
            <AnimatePresence>
              {speaker && (
                <motion.span
                  key={speaker.id}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className="skin skin-plate absolute! top-4 left-4 flex items-center gap-3 py-2 pr-4 pl-2.5"
                >
                  <Avatar user={speaker} size="md" />
                  <b className="pix text-[22px] leading-none">{speaker.name}</b>
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        )}
        {src && !playing && time === 0 && (
          <span className="pointer-events-none absolute inset-0">
            <Cover recording={recording} always scale={big ? 3 : 2} sink={0.3} />
          </span>
        )}
        {!playing && (
          <span className="pointer-events-none absolute inset-x-0 bottom-[7%] grid place-items-center">
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => setPlaying(true)}
              className="skin skin-main skin-press pointer-events-auto grid size-16 cursor-pointer place-items-center"
            >
              <Play className="size-8 translate-x-0.5" weight="fill" />
            </button>
          </span>
        )}

        {!src && line && time - line.at < 14 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 flex justify-center px-6">
            <AnimatePresence mode="popLayout">
              <motion.p
                key={line.at}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="skin skin-plate max-w-[60ch] px-5 pt-2.5 pb-4 text-center text-[15px] leading-snug font-medium"
              >
                {line.text}
              </motion.p>
            </AnimatePresence>
          </div>
        )}
      </div>

      <div className="grid gap-2 bg-[var(--sk1)] px-4 pt-2 pb-4">
        <div
          className="relative h-8 cursor-pointer touch-none"
          onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), scrub(e))}
          onPointerMove={(e) => e.buttons && scrub(e)}
          role="slider"
          aria-label="posição"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={Math.round(time)}
          tabIndex={0}
        >
          <div className="absolute inset-x-0 top-1/2 h-2.5 -translate-y-1/2 bg-[var(--sk3)] ring-[3px] ring-[var(--frame)]">
            <div className="h-full bg-[var(--film)]" style={{ width: `${(time / total) * 100}%` }} />
          </div>
          {recording.chapters.map((c) => (
            <i
              key={c.at}
              className="absolute top-1/2 h-2.5 w-[3px] -translate-y-1/2 bg-[var(--frame)]"
              style={{ left: `${(c.at / total) * 100}%` }}
            />
          ))}
          <i
            className="absolute top-1/2 h-6 w-3.5 -translate-x-1/2 -translate-y-1/2 bg-[#ffefc6] ring-[3px] ring-[var(--frame)]"
            style={{ left: `${(time / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "pausar" : "tocar"}
            className="skin skin-main skin-press grid size-10 cursor-pointer place-items-center"
          >
            {playing ? <Pause className="size-4" weight="fill" /> : <Play className="size-4 translate-x-px" weight="fill" />}
          </button>
          <span className="pix text-[22px] leading-none tabular">
            {clockTime(time)} <span className="text-chrome-mute">/ {clockTime(total)}</span>
          </span>
          {chapter && <span className="truncate text-[12.5px] text-chrome-mute max-sm:hidden">· {chapter.title}</span>}
          <span className="ml-auto flex items-center gap-4">
            <button
              onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])}
              className="pix skin skin-plain skin-press h-9 cursor-pointer px-3 text-[20px] leading-none tabular"
              aria-label="velocidade"
            >
              {String(speed).replace(".", ",")}×
            </button>
            <button
              onClick={() => frame.current?.requestFullscreen?.()}
              className="skin skin-plain skin-press grid size-9 cursor-pointer place-items-center"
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

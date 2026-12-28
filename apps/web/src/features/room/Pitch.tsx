import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, SkipForward, Stop as Square, Star } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { average, type ClientMessage, type Presentation } from "@connect/shared";
import { clockTime } from "../../lib/format";
import { cue } from "../../lib/sound";
import { Avatar } from "../../components/Avatar";
import { RoundButton } from "../../components/Button";

function useLeft(p: Presentation) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  return p.seconds - (now - p.startedAt) / 1000;
}

export function Pitch({
  p,
  meId,
  host,
  send,
}: {
  p: Presentation;
  meId: string | undefined;
  host: boolean;
  send: (m: ClientMessage) => void;
}) {
  const left = useLeft(p);
  const mine = meId ? p.votes[meId] : undefined;
  const avg = average(p.votes);
  const count = Object.keys(p.votes).length;
  const self = p.presenter.id === meId;
  const [hover, setHover] = useState(0);
  const over = left < 0;
  const share = Math.max(0, Math.min(1, left / p.seconds));

  return (
    <motion.div
      initial={{ y: -16, opacity: 0, scale: 0.96 }}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      exit={{ y: -16, opacity: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[28px] bg-card p-2 shadow-[0_0_0_1px_var(--line-strong)]"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="relative grid shrink-0">
          <svg viewBox="0 0 44 44" className="absolute -inset-1 size-[calc(100%+8px)] -rotate-90" aria-hidden="true">
            <circle cx="22" cy="22" r="20.5" fill="none" stroke="var(--fill)" strokeWidth="2.5" />
            <motion.circle
              cx="22"
              cy="22"
              r="20.5"
              fill="none"
              stroke={over ? "var(--danger)" : "var(--accent)"}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="129"
              animate={{ strokeDashoffset: 129 * (1 - share) }}
            />
          </svg>
          <Avatar user={p.presenter} size="md" />
        </span>
        <div className="grid min-w-0 leading-tight">
          <span className="text-[11.5px] text-mute">apresentando</span>
          <b className="truncate text-[14.5px] font-semibold">
            {p.presenter.name}
            {p.project && <span className="font-normal text-mute"> · {p.project.name}</span>}
          </b>
        </div>
        {p.project && (
          <a
            href={p.project.url}
            target="_blank"
            rel="noreferrer"
            className="grid size-8 press place-items-center rounded-full bg-fill"
            aria-label={`abrir ${p.project.name}`}
          >
            <ArrowUpRight className="size-4" />
          </a>
        )}
      </div>

      <b className={`text-[22px] font-semibold tabular ${over ? "text-danger" : ""}`}>
        {over ? "+" : ""}
        {clockTime(Math.abs(left))}
      </b>

      <div className="ml-auto flex items-center gap-3">
        {!self && (
          <div className="flex items-center" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="sua nota pro pitch">
            {[1, 2, 3, 4, 5].map((s) => {
              const lit = (hover || mine || 0) >= s;
              return (
                <motion.button
                  key={s}
                  whileHover={{ scale: 1.18, y: -2 }}
                  whileTap={{ scale: 0.8 }}
                  role="radio"
                  aria-checked={mine === s}
                  aria-label={`${s} ${s === 1 ? "estrela" : "estrelas"}`}
                  onMouseEnter={() => setHover(s)}
                  onClick={() => {
                    send({ t: "vote", stars: s });
                    cue("star", 0.04);
                  }}
                  className="p-1"
                >
                  <Star
                    className="size-[24px] transition-colors"
                    weight={lit ? "fill" : "regular"}
                    style={{ color: lit ? "var(--star)" : "var(--faint)" }}
                  />
                </motion.button>
              );
            })}
          </div>
        )}
        <span className="grid min-w-14 justify-items-end leading-tight">
          <span className="relative h-6 overflow-hidden text-[20px] font-semibold tabular">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={avg ?? "none"}
                className="block"
                initial={{ y: 16, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -16, opacity: 0 }}
              >
                {avg === null ? "–" : avg.toFixed(1).replace(".", ",")}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="text-[11px] text-mute">
            {count} {count === 1 ? "voto" : "votos"}
          </span>
        </span>
        {host && (
          <span className="flex gap-1">
            <RoundButton icon={SkipForward} label="chamar o próximo" tone="primary" onClick={() => send({ t: "present:next" })} />
            <RoundButton icon={Square} label="encerrar apresentação" tone="secondary" onClick={() => send({ t: "present:end" })} />
          </span>
        )}
      </div>
    </motion.div>
  );
}

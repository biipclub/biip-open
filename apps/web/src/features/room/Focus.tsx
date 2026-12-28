import { AnimatePresence, motion } from "motion/react";
import { Coffee, Play, Stop as Square, Target } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { ClientMessage, Focus, Peer } from "@connect/shared";
import { clockTime } from "../../lib/format";
import { cue } from "../../lib/sound";

const PRESETS = [
  { minutes: 25, rest: 5 },
  { minutes: 50, rest: 10 },
];

export function phaseOf(focus: Focus, now: number) {
  const cycle = (focus.minutes + focus.rest) * 60_000;
  const into = Math.max(0, now - focus.startedAt) % cycle;
  const working = into < focus.minutes * 60_000;
  const length = (working ? focus.minutes : focus.rest) * 60_000;
  const left = working ? focus.minutes * 60_000 - into : cycle - into;
  return { working, left: left / 1000, share: left / length, round: Math.floor((now - focus.startedAt) / cycle) + 1 };
}

export function FocusIsland({ focus, now }: { focus: Focus | null; now: number }) {
  if (!focus) return <span className="flex h-9 items-center px-4 text-[12.5px] font-medium">mesa de coworking</span>;
  const p = phaseOf(focus, now);
  return (
    <span className="flex h-9 items-center gap-2 px-4 text-[12.5px] font-medium">
      {p.working ? <Target className="size-3.5 text-signal" /> : <Coffee className="size-3.5 text-signal-live" />}
      {p.working ? "foco" : "pausa"} <span className="text-chrome-mute tabular">{clockTime(p.left)}</span>
    </span>
  );
}

function Ring({ share, working }: { share: number; working: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden="true">
      <circle cx="20" cy="20" r="17" fill="none" stroke="var(--fill)" strokeWidth="3" />
      <motion.circle
        cx="20"
        cy="20"
        r="17"
        fill="none"
        stroke={working ? "var(--accent)" : "var(--live)"}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="106.8"
        animate={{ strokeDashoffset: 106.8 * (1 - share) }}
        transition={{ duration: 0.6, ease: "linear" }}
      />
    </svg>
  );
}

export function FocusBar({
  focus,
  self,
  now,
  send,
}: {
  focus: Focus | null;
  self: Peer | null;
  now: number;
  send: (m: ClientMessage) => void;
}) {
  const [status, setStatus] = useState(self?.status ?? "");
  const typing = useRef(false);
  const phase = focus ? phaseOf(focus, now) : null;
  const working = phase?.working ?? null;

  useEffect(() => {
    if (!typing.current) setStatus(self?.status ?? "");
  }, [self?.status]);

  const last = useRef(working);
  useEffect(() => {
    if (last.current !== null && working !== null && last.current !== working) cue("turn", 0.05);
    last.current = working;
  }, [working]);

  const save = () => {
    typing.current = false;
    if ((self?.status ?? "") !== status.trim()) send({ t: "status", text: status });
  };

  return (
    <motion.div
      initial={{ y: -12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[28px] bg-card p-2 shadow-[0_0_0_1px_var(--line-strong)]"
    >
      <div className="flex items-center gap-3">
        <span className="relative grid size-11 place-items-center">
          <Ring share={phase?.share ?? 0} working={working ?? true} />
          {working === false ? <Coffee className="size-4 text-live" /> : <Target className="size-4 text-accent-ink" />}
        </span>
        <span className="grid leading-tight">
          <span className="text-[11.5px] text-mute">
            {phase ? `${working ? "foco" : "pausa"} · rodada ${phase.round}` : "pomodoro da mesa"}
          </span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.b
              key={phase ? String(working) : "off"}
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              className="text-[20px] font-semibold tabular"
            >
              {phase ? clockTime(phase.left) : "parado"}
            </motion.b>
          </AnimatePresence>
        </span>
      </div>

      <label className="flex h-11 min-w-[200px] flex-1 items-center gap-2 rounded-full bg-fill px-4 focus-within:shadow-[inset_0_0_0_1.5px_var(--accent)]">
        <span className="shrink-0 text-[12.5px] text-mute">tô</span>
        <input
          value={status}
          onChange={(e) => {
            typing.current = true;
            setStatus(e.target.value.slice(0, 60));
          }}
          onBlur={save}
          onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur(), save())}
          placeholder="arrumando o checkout, escrevendo a landing…"
          aria-label="no que você está trabalhando"
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-faint"
        />
      </label>

      <div className="ml-auto flex items-center gap-1.5">
        {focus ? (
          <button
            onClick={() => send({ t: "focus:stop" })}
            className="flex h-10 press items-center gap-1.5 rounded-full bg-fill px-4 text-[13px] font-medium hover:bg-fill-hover"
          >
            <Square className="size-3.5" /> parar
          </button>
        ) : (
          PRESETS.map((p) => (
            <button
              key={p.minutes}
              onClick={() => send({ t: "focus:start", ...p })}
              className="flex h-10 press items-center gap-1.5 rounded-full bg-accent px-4 text-[13px] font-semibold text-on-accent hover:bg-accent-hover"
            >
              <Play className="size-3.5" weight="fill" /> {p.minutes} + {p.rest}
            </button>
          ))
        )}
      </div>
    </motion.div>
  );
}

import { AnimatePresence, motion } from "motion/react";
import { Check, WarningCircle as CircleAlert, Info } from "@phosphor-icons/react";
import { useLayoutEffect, useSyncExternalStore } from "react";
import { CREAM, INK } from "../features/start/pixel";
import { cue } from "../lib/sound";
import { PixelButton } from "./PixelButton";

type Tone = "ok" | "warn" | "info";

interface Note {
  id: number;
  text: string;
  tone: Tone;
  action?: { label: string; run: () => void };
  ms: number;
}

let notes: Note[] = [];
let next = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function notify(text: string, tone: Tone = "info", action?: Note["action"], ms = 3600) {
  const id = next++;
  notes = [...notes, { id, text, tone, action, ms }];
  emit();
  cue(tone === "warn" ? "leave" : "pop", 0.035);
}

function dismiss(id: number) {
  notes = notes.filter((n) => n.id !== id);
  emit();
}

function useNote() {
  const list = useSyncExternalStore(subscribe, () => notes);
  const note = list[0] ?? null;
  useLayoutEffect(() => {
    if (!note) return;
    const t = setTimeout(() => dismiss(note.id), note.ms);
    return () => clearTimeout(t);
  }, [note]);
  return note;
}

const ICON = { ok: Check, warn: CircleAlert, info: Info };
const TINT = { ok: "#3f7a4a", warn: "#8e2436", info: "#b56a30" };

export function Notes() {
  const note = useNote();
  const Icon = note && ICON[note.tone];
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-[calc(24px+var(--notes-up,0px)+env(safe-area-inset-bottom))] left-6 z-[95]"
    >
      <AnimatePresence mode="wait">
        {note && Icon && (
          <motion.div
            key={note.id}
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24, transition: { duration: 0.14 } }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="skin skin-paper pointer-events-auto flex max-w-[min(420px,calc(100vw-48px))] items-center gap-3 p-3 pr-4 text-[15px] leading-snug font-semibold"
            style={{ color: INK }}
          >
            <span className="grid size-8 shrink-0 place-items-center" style={{ background: TINT[note.tone], color: CREAM }}>
              <Icon weight="bold" className="size-5" />
            </span>
            <span className="min-w-0 break-words">{note.text}</span>
            {note.action && (
              <PixelButton
                size="sm"
                tone="wine"
                className="ml-1"
                onClick={() => {
                  note.action!.run();
                  dismiss(note.id);
                }}
              >
                {note.action.label}
              </PixelButton>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

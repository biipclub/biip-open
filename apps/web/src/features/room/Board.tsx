import { AnimatePresence, motion } from "motion/react";
import { ArrowFatUp as ArrowBigUp, Plus, Trash as Trash2, X } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import type { Board as BoardState, ClientMessage, NoteColor } from "@connect/shared";
import { cue } from "../../lib/sound";
import { Avatar } from "../../components/Avatar";
import { Button, RoundButton } from "../../components/Button";

const NOTE: Record<NoteColor, string> = {
  cream: "#f2f2f2",
  mustard: "#fff08a",
  coral: "#ffc4d6",
  sage: "#c4f0b0",
  sky: "#b6dcff",
  lilac: "#dccbff",
};
const COLORS = Object.keys(NOTE) as NoteColor[];

interface Draft {
  x: number;
  y: number;
}

export function Board({
  board,
  meId,
  host,
  send,
}: {
  board: BoardState;
  meId: string | undefined;
  host: boolean;
  send: (m: ClientMessage) => void;
}) {
  const area = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [text, setText] = useState("");
  const [color, setColor] = useState<NoteColor>("mustard");
  const top = [...board.notes].sort((a, b) => b.votes.length - a.votes.length)[0];

  const at = (clientX: number, clientY: number) => {
    const r = area.current!.getBoundingClientRect();
    return {
      x: Math.max(0.04, Math.min(0.96, (clientX - r.left) / r.width)),
      y: Math.max(0.06, Math.min(0.94, (clientY - r.top) / r.height)),
    };
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft || !text.trim()) return;
    send({ t: "note:add", text, color, x: draft.x, y: draft.y });
    cue("pop", 0.04);
    setText("");
    setDraft(null);
  };

  return (
    <div className="grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[24px] bg-card">
      <header className="flex flex-wrap items-center gap-3 px-5 pt-4 pb-3">
        <span className="grid leading-tight">
          <span className="text-[11.5px] text-mute">quadro de ideias</span>
          <b className="text-[17px] font-semibold">{board.title}</b>
        </span>
        <span className="ml-auto text-[12.5px] text-mute">
          {board.notes.length} {board.notes.length === 1 ? "nota" : "notas"} · dois cliques pra colar a sua
        </span>
        <Button size="sm" tone="primary" icon={Plus} onClick={() => setDraft({ x: 0.5, y: 0.5 })}>
          nota
        </Button>
        {host && <RoundButton icon={X} label="fechar quadro" tone="secondary" size="sm" onClick={() => send({ t: "board:close" })} />}
      </header>

      <div
        ref={area}
        className="dots relative m-2 mt-0 min-h-0 overflow-hidden rounded-[18px] bg-well"
        onDoubleClick={(e) => e.target === e.currentTarget && setDraft(at(e.clientX, e.clientY))}
      >
        {board.notes.length === 0 && !draft && (
          <p className="absolute inset-0 grid place-items-center text-[14px] text-mute">
            quadro vazio. dois cliques em qualquer lugar e cola a primeira ideia.
          </p>
        )}

        <AnimatePresence>
          {board.notes.map((n, i) => {
            const mine = n.by.id === meId;
            const voted = !!meId && n.votes.includes(meId);
            const leading = top?.id === n.id && n.votes.length > 0;
            return (
              <motion.div
                key={n.id}
                drag={mine || host}
                dragMomentum={false}
                dragConstraints={area}
                onDragEnd={(e) => {
                  const pt = "clientX" in e ? (e as PointerEvent) : null;
                  if (pt) send({ t: "note:move", id: n.id, ...at(pt.clientX, pt.clientY) });
                }}
                initial={{ scale: 0.3, opacity: 0, rotate: -12 }}
                animate={{ scale: 1, opacity: 1, rotate: ((i * 37) % 7) - 3, left: `${n.x * 100}%`, top: `${n.y * 100}%` }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 22 }}
                whileDrag={{ scale: 1.06, rotate: 0, zIndex: 30 }}
                className={`absolute w-[180px] -translate-x-1/2 -translate-y-1/2 rounded-[14px] p-3 text-[#1d1d1f] shadow-[0_8px_20px_-10px_rgb(0_0_0/0.35)] ${mine || host ? "cursor-grab active:cursor-grabbing" : ""} ${leading ? "outline-2 outline-offset-2 outline-accent" : ""}`}
                style={{ background: NOTE[n.color] }}
              >
                <p className="text-[14px] leading-snug font-medium">{n.text}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium opacity-70">
                    <Avatar user={n.by} size="xs" /> {n.by.name.split(" ")[0]}
                  </span>
                  <span className="flex items-center gap-1">
                    {(mine || host) && (
                      <button
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => send({ t: "note:remove", id: n.id })}
                        aria-label="tirar nota"
                        className="grid size-6 place-items-center rounded-full opacity-50 hover:bg-black/10 hover:opacity-100"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => send({ t: "note:vote", id: n.id })}
                      aria-pressed={voted}
                      className={`flex h-6 items-center gap-0.5 rounded-full px-2 text-[12px] font-semibold ${voted ? "bg-[#1d1d1f] text-white" : "bg-black/8"}`}
                    >
                      <ArrowBigUp className="size-3.5" weight={voted ? "fill" : "bold"} /> {n.votes.length}
                    </button>
                  </span>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        <AnimatePresence>
          {draft && (
            <motion.form
              onSubmit={add}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              className="absolute z-40 grid w-[220px] -translate-x-1/2 -translate-y-1/2 gap-2 rounded-[16px] p-3 text-[#1d1d1f] shadow-menu"
              style={{ left: `${draft.x * 100}%`, top: `${draft.y * 100}%`, background: NOTE[color] }}
            >
              <textarea
                autoFocus
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 140))}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && add(e)}
                placeholder="sua ideia…"
                className="resize-none bg-transparent text-[14px] font-semibold outline-none placeholder:text-black/40"
              />
              <div className="flex items-center gap-1">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    aria-label={c}
                    className={`size-5 rounded-full border border-black/15 ${color === c ? "ring-2 ring-[#1d1d1f]" : ""}`}
                    style={{ background: NOTE[c] }}
                  />
                ))}
                <button type="button" onClick={() => setDraft(null)} className="ml-auto text-[12px] font-semibold opacity-60">
                  cancelar
                </button>
                <button className="rounded-full bg-[#1d1d1f] px-3 py-1 text-[12px] font-semibold text-white">colar</button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

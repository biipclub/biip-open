import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { PaperPlaneRight } from "@phosphor-icons/react";
import type { ChatMessage } from "@connect/shared";
import { colorOf } from "./PersonCard";
import { DonationLine } from "./Pix";

/**
 * O chat por cima do vídeo quando a call está em tela cheia (o painel lateral fica de fora da tela cheia).
 * Sem `onSay` é só leitura — quem assiste da home não fala no chat.
 */
export function FloatingChat({ chat, onSay }: { chat: ChatMessage[]; onSay?: (text: string) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const [text, setText] = useState("");
  const recent = chat.slice(-40);
  const last = recent.at(-1)?.id;
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [last]);
  return (
    <motion.aside
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 16 }}
      transition={{ type: "spring", stiffness: 340, damping: 32 }}
      aria-label="Chat da call"
      data-theme="dark"
      className="absolute top-14 right-3 bottom-[92px] z-20 flex w-[min(340px,40vw)] flex-col overflow-hidden rounded-[18px] bg-card text-text shadow-lift ring-[1.5px] ring-line-strong sm:right-4"
    >
      <ol
        ref={list}
        className="flex min-h-0 flex-1 [scrollbar-width:none] flex-col gap-1.5 overflow-y-auto px-3.5 pt-4 pb-2 text-[13.5px] leading-snug"
      >
        {recent.length === 0 && <li className="mt-auto text-[12.5px] text-white/60">Ninguém escreveu ainda.</li>}
        {recent.map((m, i) =>
          m.donation ? (
            <li key={m.id} className={i === 0 ? "mt-auto" : ""}>
              <DonationLine donation={m.donation} />
            </li>
          ) : m.nudge ? (
            <li key={m.id} className={`flex items-center gap-1.5 text-[12.5px] ${i === 0 ? "mt-auto" : ""}`}>
              <img src="/biipo/logo-64.png" alt="" className="size-4 shrink-0 rounded-full bg-signal p-px" />
              <span>
                <b className="font-bold text-signal">biip:</b> {m.text}
              </span>
            </li>
          ) : (
            <li
              key={m.id}
              className={`break-words ${i === 0 ? "mt-auto" : ""} ${m.kind === "system" ? "text-[12.5px] text-white/60 italic" : ""}`}
            >
              {m.kind !== "system" && (
                <b className="font-bold" style={{ color: colorOf(m.from) }}>
                  {m.from.name.split(" ")[0]}:{" "}
                </b>
              )}
              {m.text}
            </li>
          ),
        )}
      </ol>
      {onSay && (
        <form
          className="flex shrink-0 items-center gap-2 border-t border-white/10 p-2"
          onSubmit={(e) => {
            e.preventDefault();
            const said = text.trim();
            if (!said) return;
            onSay(said);
            setText("");
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={800}
            placeholder="Manda uma mensagem"
            aria-label="Mensagem pro chat"
            className="h-9 min-w-0 flex-1 rounded-full bg-white/10 px-3.5 text-[13.5px] text-white outline-none placeholder:text-white/50 focus:bg-white/15"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            aria-label="enviar"
            className="grid size-9 shrink-0 press place-items-center rounded-full bg-[#f0c35a] text-[#2e2108] disabled:opacity-40"
          >
            <PaperPlaneRight weight="fill" className="size-4" />
          </button>
        </form>
      )}
    </motion.aside>
  );
}

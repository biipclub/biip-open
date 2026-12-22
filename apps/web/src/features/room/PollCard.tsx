import { motion } from "motion/react";
import { X } from "@phosphor-icons/react";
import type { ClientMessage, Poll } from "@connect/shared";
import { RoundButton } from "../../components/Button";

export function PollCard({
  poll,
  meId,
  host,
  send,
}: {
  poll: Poll;
  meId: string | undefined;
  host: boolean;
  send: (m: ClientMessage) => void;
}) {
  const total = Object.keys(poll.answers).length;
  const mine = meId ? poll.answers[meId] : undefined;
  const counts = poll.options.map((_, i) => Object.values(poll.answers).filter((a) => a === i).length);
  const lead = Math.max(...counts);

  return (
    <motion.div
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 40, opacity: 0 }}
      className="grid w-[300px] gap-3 rounded-[24px] bg-card p-4 shadow-menu"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="grid gap-0.5">
          <span className="text-[11.5px] text-mute">{poll.open ? "enquete" : "enquete fechada"}</span>
          <b className="text-[15px] leading-snug font-semibold">{poll.question}</b>
        </div>
        {host && (
          <RoundButton
            icon={X}
            label={poll.open ? "fechar enquete" : "tirar enquete da tela"}
            tone="secondary"
            size="sm"
            onClick={() => send({ t: poll.open ? "poll:close" : "poll:clear" })}
          />
        )}
      </div>
      <ul className="grid gap-1.5">
        {poll.options.map((o, i) => {
          const share = total ? counts[i] / total : 0;
          return (
            <li key={o}>
              <button
                disabled={!poll.open}
                onClick={() => send({ t: "poll:answer", option: i })}
                className={`relative w-full overflow-hidden rounded-[14px] bg-fill px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-shadow ${mine === i ? "shadow-[inset_0_0_0_2px_var(--accent)]" : "hover:shadow-[inset_0_0_0_1px_var(--line-strong)]"}`}
              >
                <motion.span
                  className={`absolute inset-y-0 left-0 ${counts[i] === lead && total ? "bg-accent/30" : "bg-fill-hover"}`}
                  initial={false}
                  animate={{ width: `${share * 100}%` }}
                  transition={{ type: "spring", stiffness: 200, damping: 26 }}
                />
                <span className="relative flex justify-between gap-2">
                  {o}
                  <span className="text-[12px] text-mute tabular">{Math.round(share * 100)}%</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <span className="text-[11.5px] text-mute">
        {total} {total === 1 ? "resposta" : "respostas"}
      </span>
    </motion.div>
  );
}

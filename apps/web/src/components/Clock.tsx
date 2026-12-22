import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const TZ = "America/Sao_Paulo";
const parts = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: TZ, hour12: false });

export function useNow(every = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), every);
    return () => clearInterval(t);
  }, [every]);
  return now;
}

function Digit({ d }: { d: string }) {
  return (
    <span className="relative inline-block overflow-hidden tabular" style={{ width: "0.62em" }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={d}
          className="inline-block"
          initial={{ y: "70%", opacity: 0, filter: "blur(4px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-70%", opacity: 0, filter: "blur(4px)" }}
          transition={{ type: "spring", stiffness: 300, damping: 28 }}
        >
          {d}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Clock({ className = "" }: { className?: string }) {
  const now = useNow();
  const [h, m] = parts.format(now).split(":");
  return (
    <span className={`inline-flex items-baseline ${className}`} aria-label={`${h}:${m}`}>
      <Digit d={h[0]} />
      <Digit d={h[1]} />
      <span
        className="mx-[0.04em] -translate-y-[0.06em] transition-opacity duration-300"
        style={{ opacity: now.getSeconds() % 2 ? 0.25 : 1 }}
      >
        :
      </span>
      <Digit d={m[0]} />
      <Digit d={m[1]} />
    </span>
  );
}

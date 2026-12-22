import { AnimatePresence, motion } from "motion/react";
import { REACTIONS } from "@connect/shared";
import { Biipo, Says } from "../../components/Biipo";
import type { Burst } from "./store";

const says = (id: string) => REACTIONS.find((r) => r.id === id)?.says ?? "";

export function Reactions({ bursts }: { bursts: Burst[] }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-0" aria-live="polite">
      <AnimatePresence>
        {bursts.map((b) => {
          const x = 8 + ((b.id * 37) % 84);
          return (
            <motion.div
              key={b.id}
              className="absolute bottom-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${x}%` }}
              initial={{ y: 90, opacity: 0, scale: 0.7 }}
              animate={{ y: [90, -40, -14, -22], opacity: 1, scale: 1, rotate: [0, -6, 4, 0] }}
              exit={{ y: 90, opacity: 0, transition: { duration: 0.35, ease: "easeIn" } }}
              transition={{ duration: 0.9, times: [0, 0.45, 0.75, 1], ease: "easeOut" }}
            >
              <Says className="mb-1">
                {says(b.reaction)}
                {b.who && <span className="ml-1.5 opacity-55">{b.who.name.split(" ")[0]}</span>}
              </Says>
              <Biipo is={b.reaction} className="h-20 w-auto" />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

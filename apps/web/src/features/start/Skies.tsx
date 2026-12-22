import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Art } from "../../components/Art";
import { ART, WEATHERS, type Weather } from "./weather";

const SPRING = { type: "spring", stiffness: 480, damping: 32 } as const;

export function Skies({ weather, onPick, className = "" }: { weather: Weather; onPick: (i: number) => void; className?: string }) {
  const still = useReducedMotion();
  return (
    <div role="radiogroup" aria-label="Clima da arena" className={`skin skin-plate flex items-center gap-0.5 p-1 ${className}`}>
      {WEATHERS.map((w, i) => {
        const on = w.id === weather.id;
        return (
          <button
            key={w.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={w.label}
            title={w.label}
            onClick={() => onPick(i)}
            className={`pix relative flex h-10 cursor-pointer items-center justify-center gap-1.5 px-1.5 text-[22px] leading-none whitespace-nowrap ${on ? "text-[var(--main-ink)]" : "opacity-70 transition-[opacity,translate] hover:-translate-y-1 hover:opacity-100"}`}
          >
            {on && (
              <motion.span layoutId="sky-now" transition={still ? { duration: 0 } : SPRING} className="skin skin-main absolute inset-1" />
            )}
            <Art name={ART[w.id]} live={on} className="relative max-sm:size-6" />
            <AnimatePresence initial={false}>
              {on && (
                <motion.span
                  className="relative overflow-hidden pr-2 max-sm:hidden"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: "auto", opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={still ? { duration: 0 } : SPRING}
                >
                  {w.label}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        );
      })}
    </div>
  );
}

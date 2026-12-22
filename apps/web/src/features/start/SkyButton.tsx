import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Art } from "../../components/Art";
import { useDismiss } from "../../lib/useDismiss";
import { PixelButton } from "../../components/PixelButton";
import { useWeather } from "./useWeather";
import { ART, WEATHERS } from "./weather";

export function SkyButton() {
  const { weather, pick } = useWeather();
  const [open, setOpen] = useState(false);
  const box = useDismiss(open, () => setOpen(false));

  return (
    <div ref={box} className="relative">
      <PixelButton
        art={ART[weather.id]}
        aria-expanded={open}
        aria-label={`Trocar o tema. Agora: ${weather.label}`}
        title="Trocar o tema"
        onClick={() => setOpen(!open)}
        className="px-2.5 [&>canvas]:ml-0"
      />
      <AnimatePresence>
        {open && (
          <motion.div
            role="radiogroup"
            aria-label="Tema da arena"
            initial={{ opacity: 0, y: -10, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 480, damping: 30 }}
            style={{ transformOrigin: "top right" }}
            className="skin skin-plate absolute! top-[calc(100%+16px)] right-0 z-30 grid w-[200px] gap-1 p-2 pb-3"
          >
            {WEATHERS.map((w, i) => {
              const on = w.id === weather.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => pick(i)}
                  className={`pix relative flex h-11 cursor-pointer items-center gap-3 px-2.5 text-[22px] leading-none ${on ? "text-[var(--main-ink)]" : "hover:translate-x-1"} transition-transform duration-150`}
                >
                  {on && (
                    <motion.span
                      layoutId="sky-row"
                      transition={{ type: "spring", stiffness: 480, damping: 32 }}
                      className="skin skin-main absolute! inset-1"
                    />
                  )}
                  <Art name={ART[w.id]} live={on} className="relative" />
                  <span className="relative">{w.label}</span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

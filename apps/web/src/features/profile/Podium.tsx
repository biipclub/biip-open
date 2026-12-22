import type { Clay, Outfit } from "@connect/shared";
import { motion, useReducedMotion } from "motion/react";
import { Character } from "../../components/Character";
import { PLACES } from "../start/stage";
import { useWeather } from "../start/useWeather";

export function Podium({ outfit, clay, photo, className = "" }: { outfit: Outfit; clay: Clay; photo?: string | null; className?: string }) {
  const { weather } = useWeather();
  const still = useReducedMotion();
  const place = PLACES[weather.id].inside;
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        backgroundColor: place.back,
        backgroundImage: `url(${place.layers[0]!.src})`,
        backgroundSize: "auto 175%",
        backgroundPosition: "50% 96%",
        boxShadow: "0 -3px 0 0 var(--frame), 0 3px 0 0 var(--frame), -3px 0 0 0 var(--frame), 3px 0 0 0 var(--frame)",
      }}
    >
      <span aria-hidden className="absolute bottom-[9%] left-1/2 h-[5%] w-[42%] -translate-x-1/2 rounded-[50%] bg-black/30" />
      <motion.div
        key={photo ? "photo" : JSON.stringify([outfit, clay])}
        className="absolute inset-x-0 bottom-[8%] flex h-[78%] items-end justify-center"
        initial={still ? false : { y: -22, scaleY: 1.06 }}
        animate={{ y: 0, scaleY: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 15 }}
        style={{ transformOrigin: "50% 100%" }}
      >
        {photo ? (
          <img src={photo} alt="Sua foto" className="mb-3 aspect-square h-[78%] object-cover ring-4 ring-[var(--frame)]" />
        ) : (
          <Character outfit={outfit} clay={clay} className={`h-full w-auto [image-rendering:pixelated] ${still ? "" : "breathe"}`} />
        )}
      </motion.div>
    </div>
  );
}

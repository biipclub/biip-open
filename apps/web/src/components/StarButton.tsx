import { AnimatePresence, motion } from "motion/react";
import { Star } from "@phosphor-icons/react";
import { useState } from "react";
import type { Project } from "@connect/shared";
import { askLogin } from "../lib/gate";
import { useMe, useStar } from "../lib/queries";
import { cue } from "../lib/sound";

export function StarButton({
  project,
  size = "md",
  compact = false,
  className = "",
}: {
  project: Project;
  size?: "sm" | "md";
  compact?: boolean;
  className?: string;
}) {
  const star = useStar();
  const me = useMe();
  const [burst, setBurst] = useState(0);
  const on = project.starredByMe;
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!me) return askLogin();
    if (!on) {
      setBurst((b) => b + 1);
      cue("star", 0.04);
    }
    star.mutate({ project, on: !on });
  };
  return (
    <button
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? `tirar estrela de ${project.name}` : `dar estrela pra ${project.name}`}
      className={`relative inline-flex items-center rounded-full font-medium press ${size === "sm" ? "h-8 text-[12.5px]" : "h-9 text-[13.5px]"} ${on ? "bg-accent-soft text-accent-ink" : "bg-fill text-text hover:bg-fill-hover"} ${className}`}
    >
      <span className={`relative flex items-center gap-1.5 pl-3 ${compact ? "pr-1" : "pr-2.5"}`}>
        <motion.span
          key={String(on)}
          initial={{ scale: 0.4, rotate: -40 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 14 }}
        >
          <Star className="size-[16px]" weight={on ? "fill" : "duotone"} style={{ color: on ? "var(--star)" : undefined }} />
        </motion.span>
        {!compact && (on ? "estrelado" : "estrela")}
        <AnimatePresence>
          {burst > 0 && (
            <motion.span
              key={burst}
              className="pointer-events-none absolute top-1/2 left-[19px]"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
            >
              {Array.from({ length: 8 }, (_, i) => {
                const a = (i / 8) * Math.PI * 2;
                return (
                  <motion.i
                    key={i}
                    className="absolute size-1 rounded-full bg-star"
                    initial={{ x: 0, y: 0 }}
                    animate={{ x: Math.cos(a) * 18, y: Math.sin(a) * 18 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                  />
                );
              })}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
      {!compact && <span className={`h-[60%] w-px ${on ? "bg-accent/20" : "bg-line-strong"}`} />}
      <span className={`relative overflow-hidden tabular ${compact ? "pr-3 pl-0.5" : "px-2.5"}`}>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={project.stars}
            className="block"
            initial={{ y: on ? 14 : -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: on ? -14 : 14, opacity: 0 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
          >
            {project.stars}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}

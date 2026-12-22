import { motion, useAnimationControls } from "motion/react";
import type { Pose } from "@connect/shared";
import { pose } from "./clay";

export function Biipo({ is, className = "", alt = "" }: { is: Pose | "logo"; className?: string; alt?: string }) {
  const clay = useAnimationControls();
  const poke = () =>
    clay.start({
      scaleX: [1, 1.14, 0.94, 1.03, 1],
      scaleY: [1, 0.84, 1.08, 0.98, 1],
      y: [0, 4, -10, 0, 0],
      transition: { duration: 0.65, ease: "easeOut" },
    });
  return (
    <motion.img
      src={is === "logo" ? "/biipo/logo.webp" : pose(is)}
      alt={alt}
      draggable={false}
      animate={clay}
      onPointerDown={poke}
      onHoverStart={poke}
      style={{ transformOrigin: "50% 100%" }}
      className={`select-none ${className}`}
    />
  );
}

export function Says({
  children,
  className = "",
  tail = "left",
}: {
  children: React.ReactNode;
  className?: string;
  tail?: "left" | "right";
}) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.6, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 460, damping: 24 }}
      style={{ transformOrigin: tail === "left" ? "0% 100%" : "100% 100%" }}
      className={`inline-block rounded-[18px] bg-card px-3 py-1.5 text-[13px] font-medium whitespace-nowrap text-text shadow-lift ${tail === "left" ? "rounded-bl-[6px]" : "rounded-br-[6px]"} ${className}`}
    >
      {children}
    </motion.span>
  );
}

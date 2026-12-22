import type { Transition } from "motion/react";

export const still = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export const spring: Transition = { type: "spring", stiffness: 380, damping: 30, mass: 0.8 };

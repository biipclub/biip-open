import type { Clay, Pose } from "@connect/shared";

export const CLAY: Record<Clay, string> = {
  mustard: "#E7B23F",
  coral: "#EE8467",
  sage: "#8FA67F",
  sky: "#5DB6DA",
  ember: "#F6B26B",
  lilac: "#AE93D6",
  rose: "#F598A6",
};

export const CLAYS = Object.keys(CLAY) as Clay[];

export const pose = (p: Pose) => `/biipo/${p}.webp`;
export const LOGO = "/biipo/logo.webp";

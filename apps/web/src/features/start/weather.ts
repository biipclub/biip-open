import type { WeatherId } from "@connect/shared";
import { CloudLightning, CloudRain, CloudSun, Cloud, Moon, Sun, SunHorizon, type Icon } from "@phosphor-icons/react";

export type Rgb = [number, number, number];
export type Effect = "rays" | "stars" | "rain" | "storm" | "dusk";

export interface Weather {
  id: WeatherId;
  label: string;
  icon: Icon;
  /** Céu, do topo pro horizonte. */
  sky: Rgb[];
  /** Cor que o clima joga por cima da pedra e da areia, e o quanto (0 a 1). */
  tint: Rgb;
  stone: number;
  sand: number;
  effect?: Effect;
  clouds: Clouds;
}

export interface Clouds {
  /** Lado do sol e lado da sombra. */
  light: string;
  shade: string;
  /** Uma nuvem a cada tantos pixels da arte: menor é mais fechado. */
  gap: number;
  /** Velocidade média, em pixels da arte por segundo. */
  wind: number;
}

/** A ordem é a do botão: o dia passa, anoitece e o tempo fecha. */
export const WEATHERS: Weather[] = [
  {
    id: "dia",
    label: "Dia",
    icon: CloudSun,
    sky: [
      [95, 161, 238],
      [128, 186, 246],
      [170, 216, 252],
    ],
    tint: [0, 0, 0],
    stone: 0,
    sand: 0,
    clouds: { light: "#f6eee3", shade: "#c8d7ec", gap: 120, wind: 0.9 },
  },
  {
    id: "sol",
    label: "Sol forte",
    icon: Sun,
    sky: [
      [84, 152, 236],
      [120, 182, 247],
      [180, 222, 252],
    ],
    tint: [255, 170, 90],
    stone: 0.1,
    sand: 0.05,
    clouds: { light: "#fff6e6", shade: "#d3e2f3", gap: 200, wind: 0.6 },
    effect: "rays",
  },
  {
    id: "tarde",
    label: "Pôr do sol",
    icon: SunHorizon,
    sky: [
      [132, 80, 128],
      [206, 92, 108],
      [250, 140, 84],
      [255, 202, 98],
    ],
    tint: [255, 110, 40],
    stone: 0.12,
    sand: 0.2,
    clouds: { light: "#ffd3a0", shade: "#ec9c7e", gap: 130, wind: 0.8 },
    effect: "dusk",
  },
  {
    id: "noite",
    label: "Noite",
    icon: Moon,
    sky: [
      [48, 34, 66],
      [66, 46, 84],
      [104, 66, 104],
    ],
    tint: [44, 24, 64],
    stone: 0.3,
    sand: 0.2,
    clouds: { light: "#7a6289", shade: "#54426a", gap: 150, wind: 0.7 },
    effect: "stars",
  },
  {
    id: "nublado",
    label: "Nublado",
    icon: Cloud,
    sky: [
      [108, 120, 150],
      [138, 151, 180],
      [172, 184, 208],
    ],
    tint: [96, 88, 112],
    stone: 0.28,
    sand: 0.16,
    clouds: { light: "#bcc6da", shade: "#8b97b4", gap: 50, wind: 1.1 },
  },
  {
    id: "chuva",
    label: "Chuva",
    icon: CloudRain,
    sky: [
      [31, 26, 58],
      [36, 36, 80],
      [50, 54, 108],
    ],
    tint: [36, 28, 78],
    stone: 0.32,
    sand: 0.26,
    clouds: { light: "#4d5080", shade: "#343660", gap: 52, wind: 1.6 },
    effect: "rain",
  },
  {
    id: "tempestade",
    label: "Tempestade",
    icon: CloudLightning,
    sky: [
      [34, 20, 44],
      [46, 26, 64],
      [70, 36, 90],
    ],
    tint: [40, 16, 60],
    stone: 0.45,
    sand: 0.34,
    clouds: { light: "#54406e", shade: "#38264e", gap: 46, wind: 2.6 },
    effect: "storm",
  },
];

const KEY = "clima";

/** O clima que a pessoa deixou na última visita. */
export function savedWeather() {
  try {
    return Math.max(
      0,
      WEATHERS.findIndex((w) => w.id === localStorage.getItem(KEY)),
    );
  } catch {
    return 0;
  }
}

export function saveWeather(at: number) {
  try {
    localStorage.setItem(KEY, WEATHERS[at]!.id);
  } catch {
    // Sem armazenamento a escolha vale só nesta visita.
  }
}

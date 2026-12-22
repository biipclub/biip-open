import type { WeatherId } from "@connect/shared";
import type { ArtName } from "../../components/pixelArt";

export interface Weather {
  id: WeatherId;
  label: string;
}

export const ART: Record<WeatherId, ArtName> = {
  dia: "sol",
  sol: "eclipse",
  tarde: "poente",
  noite: "lua",
  nublado: "templo",
  chuva: "chuva",
  tempestade: "raio",
};

export const EMBLEM: Record<WeatherId, ArtName> = {
  dia: "torre",
  sol: "eclipse",
  tarde: "fogo",
  noite: "lua",
  nublado: "templo",
  chuva: "ancora",
  tempestade: "raio",
};

export const WEATHERS: Weather[] = [
  { id: "dia", label: "Dia" },
  { id: "sol", label: "Eclipse" },
  { id: "tarde", label: "Pôr do sol" },
  { id: "noite", label: "Noite" },
  { id: "nublado", label: "Olimpo" },
  { id: "chuva", label: "Porto" },
  { id: "tempestade", label: "Tempestade" },
];

const KEY = "clima";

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
  } catch {}
}

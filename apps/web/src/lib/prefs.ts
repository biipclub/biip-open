import { useSyncExternalStore } from "react";

export type Theme = "system" | "light" | "dark";

interface Prefs {
  navExpanded: boolean;
  theme: Theme;
  sounds: boolean;
  micOnJoin: boolean;
  camOnJoin: boolean;
  mic: string | null;
  cam: string | null;
  speaker: string | null;
}

const KEY = "connect:prefs";
const DEFAULTS: Prefs = {
  navExpanded: true,
  theme: "light",
  sounds: true,
  micOnJoin: false,
  camOnJoin: true,
  mic: null,
  cam: null,
  speaker: null,
};

function read(): Prefs {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Prefs>) };
  } catch {
    return DEFAULTS;
  }
}

let prefs = read();
const listeners = new Set<() => void>();

export const getPrefs = () => prefs;

export function setPrefs(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {}
  listeners.forEach((l) => l());
}

export function usePrefs() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getPrefs,
    getPrefs,
  );
}

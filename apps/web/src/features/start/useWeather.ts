import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useSyncExternalStore } from "react";
import { platformQuery } from "../../lib/queries";
import { burst } from "./burst";
import { dressAll, watchSkins } from "./paint";
import { applySkin } from "./skin";
import { wipe } from "./wipe";
import { saveWeather, savedWeather, WEATHERS } from "./weather";

const LAST = "clima-geral";
const OVER = "clima-sobre";

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

let own = { at: savedWeather(), over: read(OVER) };
const last = read(LAST);
const listeners = new Set<() => void>();
const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useWeather() {
  const { data } = useQuery(platformQuery);
  const { at, over } = useSyncExternalStore(listen, () => own);
  const general = (data ? data.weather : last) ?? "";
  const index = over === general ? -1 : WEATHERS.findIndex((w) => w.id === general);
  const now = index < 0 ? at : index;

  useEffect(() => {
    if (data) write(LAST, data.weather ?? "");
  }, [data]);

  return {
    weather: WEATHERS[now]!,
    pick: (next: number) => {
      if (next === now) return;
      wipe(WEATHERS[next]!.id, () => {
        own = { at: next, over: general };
        saveWeather(next);
        write(OVER, general);
        listeners.forEach((l) => l());
      });
    },
  };
}

export function Skin() {
  const { weather } = useWeather();
  useLayoutEffect(() => {
    applySkin(weather.id);
    dressAll();
  }, [weather.id]);
  useLayoutEffect(watchSkins, []);
  useEffect(() => {
    const press = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.(".skin-press, [role=radio]");
      if (el && !el.matches(":disabled") && !matchMedia("(prefers-reduced-motion: reduce)").matches) burst(e.clientX, e.clientY);
    };
    window.addEventListener("pointerdown", press);
    return () => window.removeEventListener("pointerdown", press);
  }, []);
  return null;
}

import { getPrefs, setPrefs, type Theme } from "./prefs";

const dark = () => matchMedia("(prefers-color-scheme: dark)");

export const resolveTheme = (t: Theme = getPrefs().theme) => (t === "system" ? (dark().matches ? "dark" : "light") : t);

function apply() {
  const root = document.documentElement;
  const next = resolveTheme();
  if (root.dataset.theme === next) return;
  const swap = () => (root.dataset.theme = next);
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(swap);
  else swap();
}

export function setTheme(theme: Theme) {
  setPrefs({ theme });
  apply();
}

export function watchTheme() {
  apply();
  dark().addEventListener("change", apply);
}

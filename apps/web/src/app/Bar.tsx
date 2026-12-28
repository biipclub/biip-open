import { motion } from "motion/react";
import { Moon, Sun } from "@phosphor-icons/react";
import { usePrefs } from "../lib/prefs";
import { resolveTheme, setTheme } from "../lib/theme";

const chromeButton =
  "press relative grid size-9 place-items-center rounded-full text-chrome-mute transition-colors hover:bg-chrome-fill hover:text-chrome-text";

export function ThemeButton() {
  usePrefs();
  const dark = resolveTheme() === "dark";
  return (
    <button
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "tema claro" : "tema escuro"}
      title="tema (T)"
      className={chromeButton}
    >
      <motion.span
        key={String(dark)}
        initial={{ rotate: -90, scale: 0.4, opacity: 0 }}
        animate={{ rotate: 0, scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: 20 }}
      >
        {dark ? <Moon className="size-[18px]" /> : <Sun className="size-[18px]" />}
      </motion.span>
    </button>
  );
}

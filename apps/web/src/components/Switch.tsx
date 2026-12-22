import { motion } from "motion/react";

export function Switch({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`relative h-[26px] w-[44px] shrink-0 rounded-full p-[2px] transition-colors duration-200 disabled:opacity-40 ${on ? "bg-live" : "bg-fill-hover"}`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 600, damping: 34 }}
        whileTap={{ width: 27 }}
        className={`block h-[22px] w-[22px] rounded-full bg-white shadow-[0_2px_4px_rgb(0_0_0/0.2)] ${on ? "ml-auto" : ""}`}
      />
    </button>
  );
}

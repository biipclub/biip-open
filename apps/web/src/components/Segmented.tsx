import { motion } from "motion/react";
import { useId } from "react";
import { spring } from "./motion";

interface Props<T extends string> {
  value: T;
  options: { value: T; label: React.ReactNode; badge?: number }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
  size?: "sm" | "md";
}

export function Segmented<T extends string>({ value, options, onChange, label, className = "", size = "md" }: Props<T>) {
  const id = useId();
  return (
    <div role="tablist" aria-label={label} className={`inline-flex rounded-full bg-fill p-[3px] ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={`relative flex flex-1 items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-colors ${size === "sm" ? "h-7 px-3 text-[12.5px]" : "h-8 px-4 text-[13px]"} ${on ? "text-text" : "text-mute hover:text-text"}`}
          >
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                transition={spring}
                className="absolute inset-0 rounded-full bg-card shadow-[0_1px_3px_rgb(0_0_0/0.12),0_0_0_0.5px_rgb(0_0_0/0.04)]"
              />
            )}
            <span className="relative">{o.label}</span>
            {!!o.badge && (
              <span className="relative grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-on-accent tabular">
                {o.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

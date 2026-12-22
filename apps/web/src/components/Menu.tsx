import { AnimatePresence, motion } from "motion/react";
import type { Icon as Glyph } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

interface Props {
  trigger: (p: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "start" | "end" | "center";
  side?: "bottom" | "top";
  className?: string;
}

const ALIGN = { start: "left-0", end: "right-0", center: "left-1/2 -translate-x-1/2" };
const ORIGIN = { start: "0%", end: "100%", center: "50%" };

export function Popover({ trigger, children, align = "end", side = "bottom", className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      {trigger({ open, toggle: () => setOpen((o) => !o) })}
      <AnimatePresence>
        {open && (
          <div className={`absolute z-[60] ${side === "top" ? "bottom-[calc(100%+10px)]" : "top-[calc(100%+8px)]"} ${ALIGN[align]}`}>
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: side === "top" ? 6 : -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
              transition={{ type: "spring", stiffness: 520, damping: 34 }}
              style={{ transformOrigin: `${ORIGIN[align]} ${side === "top" ? "100%" : "0%"}` }}
              className={`rounded-[18px] bg-card text-text shadow-menu ${className}`}
            >
              {children(() => setOpen(false))}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MenuItem({
  icon: Icon,
  children,
  onClick,
  danger,
  hint,
}: {
  icon?: Glyph;
  children: React.ReactNode;
  onClick?: () => void;
  danger?: boolean;
  hint?: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[13.5px] transition-colors hover:bg-accent hover:text-on-accent ${danger ? "text-danger" : ""}`}
    >
      {Icon && <Icon className="size-4 shrink-0 opacity-80" />}
      <span className="flex-1 truncate">{children}</span>
      {hint && <span className="text-[12px] opacity-60">{hint}</span>}
    </button>
  );
}

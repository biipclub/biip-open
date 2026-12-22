import { AnimatePresence, motion, useDragControls } from "motion/react";
import { X } from "@phosphor-icons/react";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PIXEL_FONT } from "../features/start/pixel";
import { RoundButton } from "./Button";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  width?: number;
}

const phone = () => matchMedia("(max-width: 639px)").matches;

export function Sheet({ open, onClose, title, subtitle, children, width = 520 }: Props) {
  const drag = useDragControls();

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);

  const mobile = typeof window !== "undefined" && phone();

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid items-end sm:place-items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="absolute inset-0 bg-[#1c0810]/70" onClick={onClose} />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={mobile ? { y: "100%" } : { opacity: 0, scale: 0.94, y: 8 }}
            animate={mobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={mobile ? { y: "100%" } : { opacity: 0, scale: 0.97, transition: { duration: 0.14 } }}
            transition={{ type: "spring", stiffness: 420, damping: 38 }}
            drag={mobile ? "y" : false}
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}
            style={{ maxWidth: mobile ? undefined : width }}
            className="arena-paper relative flex max-h-[92svh] w-full flex-col overflow-hidden bg-canvas text-text pixel-frame"
          >
            <div className="grid shrink-0 place-items-center pt-2 sm:hidden" onPointerDown={(e) => drag.start(e)}>
              <i className="h-1.5 w-10 rounded-full bg-fill-hover" />
            </div>
            <header
              className="flex shrink-0 items-start justify-between gap-4 px-6 pt-4 sm:pt-6"
              onPointerDown={(e) => mobile && drag.start(e)}
            >
              <div className="grid gap-1">
                <h2 className="text-[26px] leading-none font-bold [font-variant-ligatures:none]" style={{ fontFamily: PIXEL_FONT }}>
                  {title}
                </h2>
                {subtitle && <p className="text-[13.5px] text-mute">{subtitle}</p>}
              </div>
              <RoundButton icon={X} label="fechar" tone="secondary" size="sm" onClick={onClose} />
            </header>
            <div className="min-h-0 overflow-y-auto px-6 pt-5 pb-[max(24px,env(safe-area-inset-bottom))]">{children}</div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

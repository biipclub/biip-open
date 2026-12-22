import { AnimatePresence, motion, useDragControls } from "motion/react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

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
          <div className="absolute inset-0 bg-black/40" onClick={onClose} />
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
            className="relative flex max-h-[92svh] w-full flex-col overflow-hidden bg-canvas text-text pixel-frame"
          >
            <div className="grid shrink-0 place-items-center pt-2 sm:hidden" onPointerDown={(e) => drag.start(e)}>
              <i className="h-1.5 w-10 rounded-full bg-fill-hover" />
            </div>
            <header
              className="flex shrink-0 items-center justify-between gap-4 bg-accent px-3 py-1.5 text-[14px] text-black"
              onPointerDown={(e) => mobile && drag.start(e)}
            >
              <h2 className="font-bold">{title}</h2>
              <button type="button" onClick={onClose} className="hover:underline pointer-coarse:py-2">
                fechar
              </button>
            </header>
            <div className="min-h-0 overflow-y-auto px-4 pt-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              {subtitle && <p className="pb-4 text-[13px] text-mute">{subtitle}</p>}
              {children}
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

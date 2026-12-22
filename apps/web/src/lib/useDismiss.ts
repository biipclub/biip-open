import { useEffect, useRef } from "react";

export function useDismiss(open: boolean, close: () => void) {
  const box = useRef<HTMLDivElement>(null);
  const run = useRef(close);
  run.current = close;
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && run.current();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && run.current();
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return box;
}

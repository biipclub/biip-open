import { X } from "@phosphor-icons/react";
import { useEffect, useRef, type ReactNode } from "react";
import { RoundButton } from "./Button";

/** Janela nativa: abre por cima até da tela cheia. Monta aberta; Esc, fechar e clicar fora fecham. O filho decide o que rola. */
export function Modal({ title, width, onClose, children }: { title: string; width: number; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current!.showModal();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onPointerDown={(e) => e.target === dialog.current && dialog.current.close()}
      className="window m-auto max-w-none rounded-[28px] bg-card p-0 text-left text-text shadow-menu backdrop:bg-[#141413]/40"
      style={{ width: `min(${width}px, calc(100vw - 24px))` }}
    >
      <div className="grid max-h-[calc(100dvh-32px)] grid-rows-[auto_minmax(0,1fr)]">
        <header className="flex items-start justify-between gap-4 px-6 pt-6 pb-5">
          <h2 className="display text-[20px] leading-tight font-semibold">{title}</h2>
          <RoundButton icon={X} label="fechar" tone="secondary" size="sm" type="button" onClick={() => dialog.current?.close()} />
        </header>
        {children}
      </div>
    </dialog>
  );
}

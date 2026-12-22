import { useEffect, useRef, type ReactNode } from "react";

/** Janela simples: faixa amarela e o conteúdo. Monta aberta; Esc, fechar e clicar fora fecham. O filho decide o que rola. */
export function PixelDialog({
  title,
  width,
  onClose,
  children,
}: {
  title: string;
  width: number;
  onClose: () => void;
  children: ReactNode;
}) {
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
      className="m-auto max-w-none border border-line-strong bg-canvas p-0 text-left text-text backdrop:bg-black/40"
      style={{ width: `min(${width}px, calc(100vw - 16px))` }}
    >
      <div className="grid max-h-[calc(100dvh-32px)] grid-rows-[auto_minmax(0,1fr)]">
        <header className="mb-4 flex items-center justify-between gap-4 bg-accent px-3 py-1.5 text-[14px] text-black">
          <h2 className="font-bold">{title}</h2>
          <button type="button" onClick={() => dialog.current?.close()} className="hover:underline pointer-coarse:py-2">
            fechar
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

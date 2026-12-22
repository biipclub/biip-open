import { X } from "@phosphor-icons/react";
import { useEffect, useRef, type ReactNode } from "react";
import { CREAM, INK, PIXEL_FONT, pixelEdge } from "../features/start/pixel";
import { Laurels } from "./Laurels";
import { PixelButton } from "./PixelButton";

/** Modal no traço do coliseu. Monta aberto; Esc, o X e clicar fora fecham. O filho decide o que rola. */
export function PixelDialog({
  title,
  icon,
  laurels,
  width,
  onClose,
  children,
}: {
  title: string;
  icon?: ReactNode;
  /** Ramos de louro nas laterais. */
  laurels?: boolean;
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
      className="arena-paper m-auto max-w-none overflow-visible bg-transparent p-0 text-left backdrop:bg-[#1c0810]/70"
      style={{ color: INK, width: `min(${width}px, calc(100vw - 32px))` }}
    >
      {laurels && <Laurels />}
      <div
        className="grid max-h-[calc(100dvh-48px)] grid-rows-[auto_minmax(0,1fr)]"
        style={{ background: CREAM, boxShadow: pixelEdge(INK, 6) }}
      >
        <header className={`flex items-center justify-between gap-4 px-5 pt-5 pb-4 ${laurels ? "sm:px-10" : "sm:px-7"}`}>
          <h2
            className="flex items-center gap-3 text-[28px] leading-none font-bold [font-variant-ligatures:none] sm:gap-4 sm:text-[36px]"
            style={{ fontFamily: PIXEL_FONT }}
          >
            {icon}
            {title}
          </h2>
          <PixelButton size="sm" aria-label="Fechar" onClick={() => dialog.current?.close()}>
            <X weight="bold" className="size-4" />
          </PixelButton>
        </header>
        {children}
      </div>
    </dialog>
  );
}

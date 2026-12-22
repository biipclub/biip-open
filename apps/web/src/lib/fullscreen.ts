import { useCallback, useEffect, useState, type RefObject } from "react";

type Doc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void; webkitFullscreenEnabled?: boolean };
type El = HTMLElement & { webkitRequestFullscreen?: () => void };

const current = () => document.fullscreenElement ?? (document as Doc).webkitFullscreenElement ?? null;

const canFullscreen = () => typeof document !== "undefined" && !!(document.fullscreenEnabled || (document as Doc).webkitFullscreenEnabled);

export function useFullscreen(ref: RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => setOn(!!ref.current && current() === ref.current);
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, [ref]);
  const toggle = useCallback(() => {
    const el = ref.current as El | null;
    if (!el) return;
    if (current()) {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      else (document as Doc).webkitExitFullscreen?.();
    } else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else el.webkitRequestFullscreen?.();
  }, [ref]);
  return { on, toggle, supported: canFullscreen() };
}

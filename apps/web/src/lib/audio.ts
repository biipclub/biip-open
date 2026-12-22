import { useSyncExternalStore } from "react";

// Safari (e todo browser no iOS) e Firefox só deixam tocar áudio depois de um gesto do usuário.
// O <audio autoPlay> do WebRTC falha calado nesses casos: aqui a gente percebe o bloqueio
// e destrava no próximo clique/toque.

export const IOS =
  typeof navigator !== "undefined" &&
  (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

let shared: AudioContext | null = null;
export const audioContext = () => (shared ??= new AudioContext());

let blocked = false;
const listeners = new Set<() => void>();
const setBlocked = (v: boolean) => {
  // Re-arma a cada falha: os listeners são `once`, e addEventListener ignora duplicata.
  for (const type of ["click", "touchend", "keydown"]) {
    if (v) document.addEventListener(type, unlockAudio, { capture: true, once: true });
    else document.removeEventListener(type, unlockAudio, { capture: true });
  }
  if (blocked === v) return;
  blocked = v;
  listeners.forEach((l) => l());
};

// Só NotAllowedError é bloqueio; AbortError vem de trocar o srcObject no meio do play.
const notAllowed = (e: unknown) => e instanceof DOMException && e.name === "NotAllowedError";

export function playOut(el: HTMLMediaElement, track: MediaStreamTrack) {
  el.srcObject = new MediaStream([track]);
  const play = () => el.play().catch((e: unknown) => notAllowed(e) && setBlocked(true));
  const again = () => el.srcObject && el.paused && track.readyState === "live" && play();
  el.addEventListener("pause", again);
  track.addEventListener("unmute", again);
  document.addEventListener("visibilitychange", again);
  play();
  return () => {
    el.removeEventListener("pause", again);
    track.removeEventListener("unmute", again);
    document.removeEventListener("visibilitychange", again);
    el.srcObject = null;
  };
}

/** Chamar dentro de um clique: religa o AudioContext e dá play em todo áudio da sala. */
export function unlockAudio() {
  if (shared?.state === "suspended") shared.resume().catch(() => {});
  const els = [...document.querySelectorAll<HTMLAudioElement>("audio[data-peer]")].filter((el) => el.srcObject);
  Promise.all(els.map((el) => el.play())).then(
    () => setBlocked(false),
    (e: unknown) => setBlocked(notAllowed(e)),
  );
}

export function useAudioBlocked() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => blocked,
  );
}

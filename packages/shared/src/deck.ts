/** Pads do deck do Call Manager: segura pra tocar, solta pra parar. Os sons são sintetizados no navegador. */
export const PADS = [
  { id: "airhorn", label: "Buzina", color: "#ff5c5c", key: "q" },
  { id: "applause", label: "Aplausos", color: "#f0c35a", key: "w" },
  { id: "drumroll", label: "Rufar", color: "#ff9a3c", key: "e" },
  { id: "rimshot", label: "Ba-dum-tss", color: "#b48cff", key: "r" },
  { id: "ding", label: "Ding", color: "#4ee08a", key: "a" },
  { id: "whoosh", label: "Whoosh", color: "#5cc8ff", key: "s" },
  { id: "crickets", label: "Grilos", color: "#c6e85a", key: "d" },
  { id: "fail", label: "Fail", color: "#ff7ad9", key: "f" },
  { id: "impostor", label: "Impostor", color: "#8f7bff", key: "z" },
  { id: "dexter", label: "Dexter", color: "#ff6b4a", key: "x" },
  { id: "faaah", label: "Faaah", color: "#f2e3c6", key: "c" },
  { id: "chocado", label: "Chocado", color: "#5ce0c8", key: "v" },
] as const;

export type PadId = (typeof PADS)[number]["id"];
export const PAD_IDS = new Set<string>(PADS.map((p) => p.id));

/** Trilhas de fundo geradas no navegador (loop). `upload:` + url = MP3 que a moderação subiu. */
export const TRACKS = [
  { id: "lofi", label: "Lo-fi" },
  { id: "ambient", label: "Ambiente" },
  { id: "suspense", label: "Suspense" },
  { id: "groove", label: "Groove" },
] as const;

export const TRACK_IDS = new Set<string>(TRACKS.map((t) => t.id));

/** Telas que ficam por cima da call até a moderação tirar. */
export const SCENES = [
  { id: "starting", label: "Já vai começar", title: "Já vai começar", text: "Pega um café que a call começa já já." },
  { id: "brb", label: "Intervalo", title: "Intervalo", text: "Voltamos em instantes." },
  { id: "ending", label: "Encerramento", title: "Valeu por vir!", text: "Até a próxima terça." },
] as const;

export type SceneId = (typeof SCENES)[number]["id"];

/** Efeitos de passagem (uma vez só, ~2.5s). */
export const FX = [
  { id: "wipe", label: "Vinheta" },
  { id: "confetti", label: "Confete" },
  { id: "countdown", label: "3, 2, 1" },
] as const;

export type FxId = (typeof FX)[number]["id"];

export interface Music {
  track: string;
  playing: boolean;
  /** 0 a 1. */
  volume: number;
  /** Quando começou a tocar (pra quem entra depois cair no mesmo ponto do MP3). */
  since: number;
}

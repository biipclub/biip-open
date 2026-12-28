import type { Id, When } from "./types";

export const WALL_COLORS = ["white", "yellow", "pink", "blue", "green"] as const;
export type WallColor = (typeof WALL_COLORS)[number];

/** O recado oficial cabe mais texto. */
export const noteMax = (staff: boolean) => (staff ? 280 : 140);

/** Até onde dá pra colar, em pixels a partir do meio do topo do mural. */
export const WALL = { x: 440, y: 4000 };

export interface WallNote {
  id: Id;
  text: string;
  color: WallColor;
  /** Colado pela administração: fica por cima dos outros e só ela tira. */
  staff: boolean;
  x: number;
  y: number;
  at: When;
  /** null: recado do próprio biip. */
  author: { id: Id; name: string } | null;
}

/** Quem pode mover ou tirar um recado. Vale igual na tela e no servidor. */
export const ownsNote = (me: { id: Id; role: string } | null, note: { staff: boolean; author: { id: Id } | null }) =>
  !!me && (me.role === "admin" || (!note.staff && note.author?.id === me.id));

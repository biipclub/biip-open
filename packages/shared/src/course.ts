import type { PublicUser } from "./types";

/** Curso da comunidade: aulas com vídeo, quadro, skills/agents e fórum. */

/** Quanto do vídeo quem não assina assiste antes do paywall. */
export const LESSON_PREVIEW_SECONDS = 180;

export interface LessonCard {
  id: string;
  slug: string;
  position: number;
  title: string;
  summary: string;
  duration: number;
  hasVideo: boolean;
  topics: number;
  kits: number;
  updatedAt: string;
}

export type BoardKind = "note" | "text" | "image" | "frame" | "arrow";
export type BoardColor = "yellow" | "pink" | "green" | "blue" | "purple" | "orange" | "white" | "ink";
export const BOARD_KINDS: readonly BoardKind[] = ["note", "text", "image", "frame", "arrow"];
export const BOARD_COLORS: readonly BoardColor[] = ["yellow", "pink", "green", "blue", "purple", "orange", "white", "ink"];

/**
 * Um item do quadro, em coordenadas do mundo (px com zoom 1).
 * Seta: sai de (x, y) e vai até (x + w, y + h).
 */
export interface BoardItem {
  id: string;
  kind: BoardKind;
  x: number;
  y: number;
  w: number;
  h: number;
  color: BoardColor;
  /** Tamanho da fonte do texto (px com zoom 1). */
  size: number;
  text: string;
  src: string | null;
  z: number;
  /** Quem não assina recebe o texto com parte embaralhada. */
  locked: boolean;
  /** Onde começa o trecho embaralhado (null = nada embaralhado). */
  cut: number | null;
}

export type KitKind = "skill" | "agent";

export interface LessonKit {
  id: string;
  kind: KitKind;
  name: string;
  description: string;
  filename: string;
  body: string;
  position: number;
  locked: boolean;
  cut: number | null;
}

export interface LessonDetail {
  lesson: LessonCard;
  /** Anotações da aula em HTML já tratado (parte embaralhada pra quem não assina). */
  notesHtml: string;
  items: BoardItem[];
  kits: LessonKit[];
  access: boolean;
  editor: boolean;
  previewSeconds: number;
  prev: { slug: string; title: string; position: number } | null;
  next: { slug: string; title: string; position: number } | null;
}

export interface ForumPost {
  id: string;
  parentId: string | null;
  title: string | null;
  body: string;
  author: PublicUser;
  votes: number;
  votedByMe: boolean;
  createdAt: string;
  locked: boolean;
  cut: number | null;
}

export const lessonLabel = (l: Pick<LessonCard, "position" | "title">) => `Aula ${l.position}: ${l.title}`;

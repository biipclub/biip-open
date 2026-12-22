import type { PublicUser, Role } from "./types";

export const WEATHER_IDS = ["dia", "sol", "tarde", "noite", "nublado", "chuva", "tempestade"] as const;
export type WeatherId = (typeof WEATHER_IDS)[number];

export interface Platform {
  /** Clima que o admin escolheu pra todo mundo. Sem ele, cada pessoa escolhe o seu. */
  weather: WeatherId | null;
  /** O evento aberto agora: só com ele a porta do meio da arena destranca. */
  open: { roomId: string; title: string; openedAt: string } | null;
}

export interface Member {
  user: PublicUser;
  email: string | null;
  joinedAt: string;
  banned: boolean;
}

export const ROLES: Role[] = ["member", "host", "moderator", "admin"];

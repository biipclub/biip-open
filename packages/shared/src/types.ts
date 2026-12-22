import type { Outfit } from "./outfit";
import type { Focus } from "./protocol";

export type Id = string;
export type When = string;

export type Role = "member" | "host" | "moderator" | "admin";

/** Selo de assinante: `sub3` = 3º mês assinando o club. */
export type SubBadge = `sub${number}`;

/** Selos de conquista mostrados junto do nome no chat. */
export type Badge = "top1" | "top2" | "top3" | "streak" | "verified" | "dev" | "seo" | SubBadge;

type Fixed = Exclude<Badge, SubBadge>;

export const BADGES: Record<Fixed, { emoji: string; says: string }> = {
  top1: { emoji: "🥇", says: "top 1 do ranking da semana" },
  top2: { emoji: "🥈", says: "top 2 do ranking da semana" },
  top3: { emoji: "🥉", says: "top 3 do ranking da semana" },
  streak: { emoji: "🔥", says: "presença em sequência no cowork" },
  verified: { emoji: "✅", says: "founder verificado pela biip" },
  dev: { emoji: "💻", says: "dev do biip" },
  seo: { emoji: "🔎", says: "SEO Student: esteve na aula do Luis Hoshina" },
};

export const EVENT_BADGES: Record<string, Badge> = {
  e_c79562a8761dda: "seo",
};

/** Uma cor por mês de assinatura; no 13º mês o ciclo recomeça (o número no selo continua subindo). */
export const SUB_COLORS = [
  "#4ee08a", // 1 verde club
  "#5cc8ff", // 2 azul céu
  "#7c9dff", // 3 anil
  "#b48cff", // 4 lilás
  "#ff7ad9", // 5 rosa
  "#ff6b6b", // 6 coral
  "#ff9a3c", // 7 laranja
  "#f0c35a", // 8 mostarda
  "#c6e85a", // 9 lima
  "#3fd6c0", // 10 turquesa
  "#e8e2d4", // 11 pérola
  "#ffd166", // 12 ouro (1 ano)
] as const;

export const subBadge = (months: number): SubBadge => `sub${months}`;
export const subMonths = (b: Badge): number | null => (b.startsWith("sub") ? Number(b.slice(3)) || null : null);
export const subColor = (months: number) => SUB_COLORS[(Math.max(1, months) - 1) % SUB_COLORS.length];
export const subSays = (months: number) => (months === 1 ? "Assinante · 1º mês" : `Assinante há ${months} meses`);

/** Emoji + texto de qualquer selo, inclusive os de assinante. */
export function badgeInfo(b: Badge): { emoji: string; says: string } {
  const m = subMonths(b);
  return m ? { emoji: "⭐", says: subSays(m) } : BADGES[b as Fixed];
}

/** Meses de assinatura contando o mês corrente: no dia em que assina já é o 1º mês. */
export function monthsSince(since: number, now = Date.now()): number {
  const a = new Date(since);
  const b = new Date(now);
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) months--;
  return Math.max(1, months + 1);
}

/** Vagas de anúncio na vitrine da LP: 6 cards na tela, cada um com frente e verso. */
export const AD_SPOTS = 12;
export const AD_CARDS = AD_SPOTS / 2;

export type Access = "full" | "visitor";

export type Clay = "mustard" | "coral" | "sage" | "sky" | "ember" | "lilac" | "rose";

export type Pose = "waving" | "phone" | "magnifier" | "writing" | "highfive" | "walking" | "celebrating" | "thinking";

export interface User {
  id: Id;
  handle: string;
  name: string;
  avatarUrl: string | null;
  clay: Clay;
  pose: Pose;
  /** O personagem que a pessoa montou. Sem ele vale a foto, ou o castelinho. */
  outfit?: Outfit | null;
  role: Role;
  bio: string;
  github: string | null;
  email: string | null;
  access: Access;
  hasActiveSubscription?: boolean;
  onboarded: boolean;
  joinedAt: When;
}

export type PublicUser = Pick<User, "id" | "handle" | "name" | "avatarUrl" | "clay" | "pose" | "outfit" | "role" | "bio" | "github">;

export type Stage = "ideia" | "construindo" | "beta" | "no-ar" | "receita";

export interface LinkPreview {
  url: string;
  title: string;
  description: string;
  image: string | null;
  shot: string | null;
  favicon: string | null;
  color: string | null;
}

export interface Project {
  id: Id;
  slug: string;
  name: string;
  tagline: string;
  url: string;
  repo: string | null;
  stage: Stage;
  tags: string[];
  owner: PublicUser;
  preview: LinkPreview | null;
  stars: number;
  votes: number;
  presentations: number;
  comments: number;
  starredByMe: boolean;
  createdAt: When;
}

export interface Comment {
  id: Id;
  projectId: Id;
  parentId: Id | null;
  body: string;
  author: PublicUser;
  votes: number;
  votedByMe: boolean;
  createdAt: When;
}

export type EventKind = "tersaas" | "pitch" | "board" | "convidado" | "livre" | "cowork" | "principal";

export interface ConnectEvent {
  id: Id;
  kind: EventKind;
  title: string;
  description: string;
  startsAt: When;
  duration: number;
  host: PublicUser;
  roomId: Id;
  lineup: { user: PublicUser; project: Project | null }[];
  rsvp: number;
  goingByMe: boolean;
  weekly: boolean;
  mySlot: Slot | null;
  waiting: number;
}

export type SlotStatus = "pending" | "approved" | "declined";

export interface Slot {
  id: Id;
  eventId: Id;
  startsAt: When;
  user: PublicUser;
  project: Project | null;
  note: string;
  status: SlotStatus;
  position: number;
  createdAt: When;
}

export interface RoomSummary {
  id: Id;
  title: string;
  kind: EventKind;
  live: boolean;
  startedAt: When | null;
  people: PublicUser[];
  count: number;
  eventId: Id | null;
  recording: boolean;
}

export type DeskVibe = "foco" | "papo" | "lofi";

export interface Seat {
  user: PublicUser;
  status: string | null;
}

export interface Desk {
  id: Id;
  name: string;
  description: string;
  vibe: DeskVibe;
  pose: Pose;
  host: PublicUser;
  seats: Seat[];
  focus: Focus | null;
  createdAt: When;
}

export interface Skill {
  id: Id;
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  body: string;
  url: string | null;
  source: string | null;
  origin: string | null;
  author: PublicUser;
  uses: number;
  usedByMe: boolean;
  copies: number;
  createdAt: When;
}

export interface Chapter {
  at: number;
  title: string;
  presenter?: PublicUser;
  projectId?: Id;
}

export interface Recording {
  id: Id;
  roomId: Id;
  eventId: Id | null;
  title: string;
  kind: EventKind;
  startedAt: When;
  duration: number;
  videoUrl: string | null;
  poster: string | null;
  expiresAt: When;
  chapters: Chapter[];
  people: PublicUser[];
  recapReady: boolean;
  byId: Id | null;
  /** Tem vídeo guardado (mesmo quando o videoUrl vem vazio pra quem não assina). */
  playable: boolean;
}

export interface TranscriptLine {
  at: number;
  who: PublicUser;
  text: string;
}

export interface Recap {
  recordingId: Id;
  summary: string;
  highlights: string[];
  decisions: string[];
  actions: { who: string; what: string }[];
  feedback: { projectId: Id; project: string; presenter: string; points: string[] }[];
  topics: string[];
  createdAt: When;
}

export type NoticeKind = "your-turn" | "recording-ready" | "starred" | "slot" | "service";

export interface Notice {
  id: Id;
  kind: NoticeKind;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: When;
  from: PublicUser | null;
}

export type Period = "semana" | "mes" | "sempre";

export interface RankRow {
  rank: number;
  move: number;
  user: PublicUser;
  project: Project;
  score: number;
  stars: number;
  votes: number;
  presentations: number;
  streak: number;
}

export interface PresenceSticker {
  eventId: string;
  title: string;
  startsAt: When;
}

/** O cartãozinho que abre ao clicar na foto de alguém no chat — público, sem login. */
export interface PersonCard {
  user: PublicUser;
  joinedAt: When;
  projects: number;
  stars: number;
  streak: number;
  /** Meses como assinante (só enquanto a assinatura está ativa). */
  subMonths: number | null;
  dev: boolean;
  stickers: PresenceSticker[];
}

export interface Profile {
  user: PublicUser;
  joinedAt: When;
  projects: Project[];
  stars: number;
  votes: number;
  presentations: number;
  streak: number;
  weeks: boolean[];
  recordings: Recording[];
  subMonths: number | null;
  dev: boolean;
  stickers: PresenceSticker[];
}

export interface Post {
  id: Id;
  slug: string;
  title: string;
  summary: string;
  body: string;
  author: PublicUser;
  createdAt: When;
  updatedAt: When;
}

export interface Session {
  user: User;
  expiresIn: number;
  join: string | null;
  whatsapp: string | null;
}

export interface BillingSummary {
  paymentMethod?: "pix" | "card" | "gift" | null;
  status: "ACTIVE" | "CANCELLED" | "PENDING" | "EXPIRED" | "NONE";
  periodEndsAt: string | null;
  daysRemaining: number | null;
  trial: boolean;
  canCancel: boolean;
  join: string | null;
  /** Acesso com data de fim (Pix/cortesia) perto de vencer, em carência ou vencido: mostrar "renovar". */
  renewal?: Renewal | null;
}

export interface Renewal {
  state: "soon" | "grace" | "expired";
  method: "pix" | "gift";
  endsAt: string;
  /** Até quando a carência segura o acesso depois do fim. */
  graceEndsAt: string;
}

export interface ManagedAd {
  id: string;
  name: string;
  website: string;
  email: string;
  whatsapp: string;
  status: string;
  visibility: "visible" | "hidden" | "archived";
  checkout_id: string | null;
  checkout_url: string | null;
  created_at: number;
  starts_at: number | null;
  ends_at: number | null;
}

export interface AdminDashboard {
  members: { total: number; onboarded: number; newLast30: number; moderators: number; admins: number };
  subscribersActive: number;
  revenue: { totalCents: number; paidCount: number };
  signupsPerWeek: { weekStart: number; count: number }[];
  paymentsPerWeek: { weekStart: number; count: number; cents: number }[];
  leadsByStatus: { status: string; count: number }[];
  leadsByRevenue: { revenue: string; count: number }[];
}

export interface GroupCheckout {
  id: string;
  status: string;
  amount: number;
  pixCode: string | null;
  pixImage: string | null;
  expiresAt: number | null;
}

export interface MembershipPayment {
  id: string;
  method: "pix" | "card";
  status: string;
  amount: number;
  checkoutUrl: string | null;
  pixCode: string | null;
  pixImage: string | null;
  expiresAt: number | null;
  accessUntil: number | null;
}

/** Pix mandado pela tela /donate durante a call: pergunta pra ser lida ou pedido de pitch. */
export type DonationKind = "question" | "pitch" | "sponsor";

/** Valor mínimo em centavos de cada tipo. */
export const DONATION_MIN: Record<DonationKind, number> = { question: 500, pitch: 1000, sponsor: 1500 };
export const DONATION_MAX = 500_000;

export const SPONSOR_MINUTES = [5, 10, 15, 20, 30] as const;

export const sponsorPrice = (minutes: number, current: { amount: number; minutes: number | null } | null) =>
  (minutes / 5) * (current ? 2 * Math.ceil(current.amount / ((current.minutes ?? 5) / 5)) : DONATION_MIN.sponsor);

export interface Donation {
  id: Id;
  roomId: Id;
  kind: DonationKind;
  name: string;
  message: string;
  site: string | null;
  banner: string | null;
  amount: number;
  paidAt: number;
  done: boolean;
  user: PublicUser | null;
  minutes: number | null;
}

export interface DonationCheckout {
  id: Id;
  status: string;
  amount: number;
  pixCode: string | null;
  pixImage: string | null;
  expiresAt: number | null;
  /** Só na resposta de quem abriu o checkout do pitch: autoriza subir o banner depois do Pix pago. */
  bannerToken?: string;
}

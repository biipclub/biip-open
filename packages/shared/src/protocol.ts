import type { Badge, Donation, Id, Pose, Project, PublicUser } from "./types";
import type { FxId, Music, PadId, SceneId } from "./deck";

export interface TrackRef {
  sessionId: string;
  trackName: string;
  location?: "local" | "remote";
  mid?: string | null;
}

export interface PeerTracks {
  mic?: TrackRef;
  cam?: TrackRef;
  screen?: TrackRef;
  screenAudio?: TrackRef;
}

export interface Peer {
  id: Id;
  user: PublicUser;
  tracks: PeerTracks;
  mic: boolean;
  cam: boolean;
  sharing: boolean;
  hand: number | null;
  status: string | null;
  joinedAt: number;
  badges?: Badge[];
}

export interface ChatMessage {
  id: Id;
  from: PublicUser;
  text: string;
  at: number;
  kind?: "text" | "system";
  badges?: Badge[];
  replyTo?: { id: Id; name: string; text: string } | null;
  reactions?: Record<string, Id[]>;
  donation?: Donation;
  nudge?: boolean;
}

export const CHAT_EMOJI = ["👍", "❤️", "😂", "🎉", "😮", "🙏"] as const;

/** Um registro da sessão: quem levantou ou abaixou a mão e quando. */
export interface HandMark {
  user: PublicUser;
  up: boolean;
  at: number;
}

export interface Presentation {
  presenter: PublicUser;
  project: Project | null;
  startedAt: number;
  seconds: number;
  votes: Record<Id, number>;
}

export type NoteColor = "cream" | "mustard" | "coral" | "sage" | "sky" | "lilac";

export interface BoardNote {
  id: Id;
  text: string;
  by: PublicUser;
  color: NoteColor;
  x: number;
  y: number;
  votes: Id[];
  at: number;
}

export interface Board {
  title: string;
  open: boolean;
  notes: BoardNote[];
}

export interface Poll {
  id: Id;
  question: string;
  options: string[];
  answers: Record<Id, number>;
  open: boolean;
}

export interface Focus {
  startedAt: number;
  minutes: number;
  rest: number;
}

export interface RoomState {
  title: string;
  hostIds: Id[];
  presentation: Presentation | null;
  lineup: { user: PublicUser; project: Project | null }[];
  board: Board | null;
  poll: Poll | null;
  spotlight: Id | null;
  /** `by` é o peer cujo navegador grava; `paused` quando a moderação pausou. */
  recording: { by: Id; since: number; paused?: boolean } | null;
  focus: Focus | null;
  /** Ordem manual da fila de mãos (peer ids) — quem não está aqui segue por ordem de chegada. */
  handOrder: Id[];
  /**
   * A fila de mãos por pessoa (não por conexão), na ordem: sobrevive a queda de internet e a deploy (que
   * derruba todo mundo). Quem volta em até HAND_GRACE recupera a mão e o lugar. `gone` = quando caiu.
   */
  raised: { userId: Id; at: number; gone: number | null }[];
  /** Histórico de mão levantada/abaixada da sessão atual. */
  handLog: HandMark[];
  /** Cards garantidos na primeira página do grid de todo mundo. */
  pinned: Id[];
  /** Mensagem do chat em evidência sobre o grid. */
  featured: ChatMessage | null;
  /** Quem pode falar no chat: todo mundo do club, só quem está na call, ou ninguém (pausado). Host fala sempre. */
  chatMode: ChatMode;
  /** Modo lento: segundos entre mensagens da mesma pessoa (0 = desligado). */
  slow: number;
  /** QR Code do /donate na tela da call (liga/desliga pela moderação). */
  pix: boolean;
  /** Pix em destaque na tela: aparece sozinho quando cai e some depois de ALERT_MS (ou quando a moderação tira). */
  alert: (Donation & { shownAt: number }) | null;
  sponsor: (Donation & { until: number }) | null;
  /** Deck do Call Manager: música de fundo, volume dos pads, tela por cima e último efeito de passagem. */
  music: Music | null;
  padVolume: number;
  scene: { id: SceneId; since: number } | null;
  fx: { id: FxId; at: number } | null;
}

/** Quanto tempo o alerta de Pix fica na tela. */
export const ALERT_MS = 60_000;

export type ChatMode = "open" | "call" | "off";

export type RecordAction = "start" | "pause" | "resume" | "stop";

export type Reaction = Pose;

export type ClientMessage =
  | { t: "join"; mic: boolean; cam: boolean }
  | { t: "tracks"; tracks: PeerTracks }
  | { t: "state"; mic?: boolean; cam?: boolean; sharing?: boolean }
  | { t: "hand"; up: boolean }
  /** Entra ou sai da fila de apresentação por conta própria. */
  | { t: "lineup:me"; on: boolean }
  | { t: "chat"; text: string; replyTo?: Id }
  | { t: "chat:react"; id: Id; emoji: string }
  | { t: "react"; reaction: Reaction }
  | { t: "vote"; stars: number }
  | { t: "note:add"; text: string; color: NoteColor; x: number; y: number }
  | { t: "note:move"; id: Id; x: number; y: number }
  | { t: "note:vote"; id: Id }
  | { t: "note:remove"; id: Id }
  | { t: "poll:answer"; option: number }
  | { t: "status"; text: string }
  | { t: "focus:start"; minutes: number; rest: number }
  | { t: "focus:stop" }
  | { t: "present:start"; userId: Id; seconds: number }
  | { t: "present:next" }
  | { t: "present:end" }
  | { t: "lineup:set"; userIds: Id[] }
  | { t: "board:open"; title: string }
  | { t: "board:close" }
  | { t: "poll:open"; question: string; options: string[] }
  | { t: "poll:close" }
  | { t: "poll:clear" }
  | { t: "spotlight"; peerId: Id | null }
  | { t: "record"; on: boolean }
  | { t: "lower"; peerId: Id }
  | { t: "hands:order"; peerIds: Id[] }
  | { t: "feature"; id: Id | null }
  | { t: "pin"; peerId: Id; on: boolean }
  | { t: "mute"; peerId: Id }
  | { t: "kick"; peerId: Id }
  | { t: "ban"; userId: Id }
  | { t: "end" }
  | { t: "title"; title: string }
  | { t: "announce"; text: string }
  | { t: "chat:mode"; mode: ChatMode }
  | { t: "chat:slow"; seconds: number }
  | { t: "chat:delete"; id: Id }
  | { t: "mute:all" }
  | { t: "hands:clear" }
  | { t: "pix:widget"; on: boolean }
  | { t: "nudge" }
  | { t: "music"; track?: string; playing?: boolean; volume?: number }
  | { t: "pad:volume"; volume: number }
  | { t: "pad"; id: PadId; on: boolean }
  | { t: "scene"; id: SceneId | null }
  | { t: "fx"; id: FxId }
  | { t: "alert:clear" }
  /** Moderação (de dentro ou do painel) pede: o servidor escolhe um host na call pra gravar. */
  | { t: "record:ask"; action: RecordAction }
  /** Quem está gravando avisa que pausou ou retomou. */
  | { t: "record:pause"; paused: boolean }
  | { t: "ping" };

export type ServerMessage =
  | { t: "welcome"; self: Id; peers: Peer[]; state: RoomState; chat: ChatMessage[] }
  | { t: "peer:join"; peer: Peer }
  | { t: "peer:update"; peer: Peer }
  | { t: "peer:leave"; id: Id }
  | { t: "chat"; message: ChatMessage }
  | { t: "chat:update"; message: ChatMessage }
  | { t: "chat:remove"; id: Id }
  | { t: "react"; peerId: Id; reaction: Reaction }
  | { t: "mute" }
  | { t: "kicked"; reason: "kick" | "ban" }
  | { t: "state"; state: RoomState }
  | { t: "notice"; text: string }
  /** Ordem pro navegador que grava (ou vai gravar). */
  | { t: "record:do"; action: RecordAction }
  | { t: "ended"; recordingId: Id | null }
  /** Pad do deck apertado (on) ou solto (off) pela moderação. */
  | { t: "pad"; id: PadId; on: boolean }
  /** A sala saiu do ar: quem está nela vai pra outra call. */
  | { t: "move"; roomId: Id }
  /** Quantas pessoas estão na call + assistindo de fora. */
  | { t: "audience"; watching: number }
  | { t: "pong" };

export const REACTIONS: { id: Reaction; says: string; key: string }[] = [
  { id: "highfive", says: "boa!", key: "1" },
  { id: "celebrating", says: "brabo", key: "2" },
  { id: "waving", says: "amei", key: "3" },
  { id: "thinking", says: "hmm…", key: "4" },
  { id: "magnifier", says: "olho nisso", key: "5" },
  { id: "writing", says: "anotei", key: "6" },
  { id: "phone", says: "manda o link", key: "7" },
  { id: "walking", says: "bora!", key: "8" },
];

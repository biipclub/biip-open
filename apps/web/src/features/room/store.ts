import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ChatMessage, ClientMessage, Peer, PublicUser, Reaction, RecordAction, RoomState, ServerMessage } from "@connect/shared";
import { cue } from "../../lib/sound";
import { connectRoom, watchRoom, type RoomLink } from "./link";

export interface Burst {
  id: number;
  peerId: string;
  who: PublicUser | null;
  reaction: Reaction;
}

export interface RoomView {
  status: "connecting" | "open" | "lost";
  self: string | null;
  /** Conta os welcomes: cada um é uma conexão nova com a sala, e o Call reanuncia faixas e mic/câmera. */
  welcomed: number;
  peers: Map<string, Peer>;
  state: RoomState | null;
  chat: ChatMessage[];
  unread: number;
  bursts: Burst[];
  ended: boolean;
  /** A sala saiu do ar e mandou todo mundo pra esta outra. */
  movedTo: string | null;
  /** Pads do deck que a moderação está segurando agora (id → quando apertou). */
  pads: Record<string, number>;
  /** Conta os mutes forçados pela moderação — o Call reage desligando o mic local. */
  muted: number;
  kicked: "kick" | "ban" | null;
  /** Conexões abertas na sala: quem está na call + quem assiste de fora. */
  watching: number;
  /** Último anúncio da moderação (o Call mostra na ilha). */
  notice: { text: string; at: number } | null;
  /** Ordem de gravação vinda da moderação (pra este navegador). */
  recordCmd: { action: RecordAction; at: number } | null;
}

const EMPTY: RoomView = {
  status: "connecting",
  self: null,
  welcomed: 0,
  peers: new Map(),
  state: null,
  chat: [],
  unread: 0,
  bursts: [],
  ended: false,
  movedTo: null,
  pads: {},
  muted: 0,
  kicked: null,
  watching: 0,
  notice: null,
  recordCmd: null,
};
let burstId = 1;

function mergeChat(old: ChatMessage[], fresh: ChatMessage[]) {
  // Chamada do biip pro Pix só fica se a sala ainda tem: quando a sala reinicia, elas somem do chat.
  const byId = new Map(old.filter((c) => !c.nudge).map((c) => [c.id, c]));
  for (const c of fresh) byId.set(c.id, c);
  return [...byId.values()].sort((a, b) => a.at - b.at).slice(-200);
}

class RoomStore {
  view: RoomView = EMPTY;
  private fns = new Set<() => void>();
  chatOpen = false;
  link: RoomLink | null = null;

  set(patch: Partial<RoomView>) {
    this.view = { ...this.view, ...patch };
    this.fns.forEach((f) => f());
  }

  subscribe = (fn: () => void) => {
    this.fns.add(fn);
    return () => this.fns.delete(fn);
  };

  apply(m: ServerMessage) {
    const v = this.view;
    switch (m.t) {
      case "welcome":
        return this.set({
          self: m.self,
          welcomed: v.welcomed + 1,
          peers: new Map(m.peers.map((p) => [p.id, p])),
          state: m.state,
          // Reconexão: o servidor só manda as últimas 80; junta com o que já estava na tela pra conversa não encolher.
          chat: v.welcomed ? mergeChat(v.chat, m.chat) : m.chat,
        });
      case "peer:join": {
        const peers = new Map(v.peers).set(m.peer.id, m.peer);
        return this.set({ peers });
      }
      case "peer:update": {
        const before = v.peers.get(m.peer.id);
        if (before && before.hand === null && m.peer.hand !== null && m.peer.id !== v.self) cue("hand", 0.03);
        return this.set({ peers: new Map(v.peers).set(m.peer.id, m.peer) });
      }
      case "peer:leave": {
        const peers = new Map(v.peers);
        peers.delete(m.id);
        return this.set({ peers });
      }
      case "chat":
        return this.set({
          chat: [...v.chat.slice(-199), m.message],
          unread: this.chatOpen || m.message.from.id === v.peers.get(v.self ?? "")?.user.id ? 0 : v.unread + 1,
        });
      case "chat:update":
        return this.set({ chat: v.chat.map((c) => (c.id === m.message.id ? m.message : c)) });
      case "chat:remove":
        return this.set({ chat: v.chat.filter((c) => c.id !== m.id) });
      case "record:do":
        return this.set({ recordCmd: { action: m.action, at: Date.now() } });
      case "notice":
        return this.set({ notice: { text: m.text, at: Date.now() } });
      case "react": {
        const burst: Burst = { id: burstId++, peerId: m.peerId, who: v.peers.get(m.peerId)?.user ?? null, reaction: m.reaction };
        setTimeout(() => this.set({ bursts: this.view.bursts.filter((b) => b.id !== burst.id) }), 2600);
        return this.set({ bursts: [...v.bursts.slice(-12), burst] });
      }
      case "state":
        return this.set({ state: m.state });
      case "mute":
        return this.set({ muted: v.muted + 1 });
      case "kicked":
        return this.set({ kicked: m.reason });
      case "ended":
        return this.set({ ended: true });
      case "move":
        return this.set({ movedTo: m.roomId });
      case "pad": {
        const pads = { ...v.pads };
        if (m.on) pads[m.id] = Date.now();
        else delete pads[m.id];
        return this.set({ pads });
      }
      case "audience":
        return this.set({ watching: m.watching });
      default:
        return;
    }
  }
}

// Um store por sala, pro Painel de Moderação enxergar a mesma conexão do Call.
const stores = new Map<string, RoomStore>();

function roomStore(roomId: string) {
  let store = stores.get(roomId);
  if (!store) {
    store = new RoomStore();
    stores.set(roomId, store);
  }
  return store;
}

interface Room {
  view: RoomView;
  send: (m: ClientMessage) => void;
  markRead: (open: boolean) => void;
}

export function useRoom(roomId: string, user: PublicUser | null, enabled: boolean): Room {
  const [store] = useState(() => roomStore(roomId));
  const link = useRef<RoomLink | null>(null);
  const view = useSyncExternalStore(store.subscribe, () => store.view);

  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true;
    connectRoom(
      roomId,
      (m) => {
        if (!alive) return;
        store.apply(m);
        // Expulso ou banido: fecha por aqui também pra não tentar reconectar.
        if (m.t === "kicked") link.current?.close();
      },
      (status) => alive && store.set({ status }),
    ).then((l) => {
      if (alive) {
        link.current = l;
        store.link = l;
      } else l.close();
    });
    return () => {
      alive = false;
      link.current?.close();
      link.current = null;
      store.link = null;
      store.set(EMPTY);
    };
  }, [roomId, enabled, user?.id]);

  return {
    view,
    send: (m) => link.current?.send(m),
    markRead: (open) => {
      store.chatOpen = open;
      if (open) store.set({ unread: 0 });
    },
  };
}

/** Assiste a sala de fora (página inicial): mesma visão da call, sem entrar nela. */
export function useWatch(
  roomId: string,
  signedIn: boolean,
): { view: RoomView; say: (text: string, replyTo?: string) => void; send: (m: ClientMessage) => void } {
  const [store] = useState(() => new RoomStore());
  const link = useRef<RoomLink | null>(null);
  const view = useSyncExternalStore(store.subscribe, () => store.view);

  useEffect(() => {
    if (!roomId) return;
    store.chatOpen = true;
    const l = watchRoom(
      roomId,
      (m) => store.apply(m),
      (status) => store.set({ status }),
    );
    link.current = l;
    return () => {
      l.close();
      link.current = null;
      store.set(EMPTY);
    };
    // Reconecta quando a sessão muda: o chat só aceita mensagem de quem entrou.
  }, [store, roomId, signedIn]);

  return {
    view,
    say: (text, replyTo) => link.current?.send({ t: "chat", text, replyTo }),
    send: (m) => link.current?.send(m),
  };
}

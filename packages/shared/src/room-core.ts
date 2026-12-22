import {
  CHAT_EMOJI,
  REACTIONS,
  type Board,
  type BoardNote,
  type ChatMessage,
  type ClientMessage,
  type Peer,
  type Poll,
  type RoomState,
  type ServerMessage,
} from "./protocol";
import type { Badge, Donation, Id, Pose, Project, PublicUser } from "./types";
import { CHAT_REACT_LIMIT, Limiter, REACT_LIMIT } from "./limit";
import { FX, PAD_IDS, SCENES, TRACK_IDS } from "./deck";

export type Out = { to: "all" | "others" | Id; message: ServerMessage; except?: Id };

interface CoreHooks {
  projectOf(userId: Id): Project | null;
  id(): string;
  now(): number;
  onPitchEnd?(p: { presenterId: Id; projectId: Id | null; votes: Record<Id, number> }): void;
  onRecord?(on: boolean, by: Id): void;
  onEnd?(): void;
  onBan?(userId: Id, byId: Id): void;
  onTitle?(title: string): void;
}

const MAX_CHAT = 200;
const MAX_NOTE = 140;
const MAX_TEXT = 800;
const MAX_STATUS = 60;
const MAX_HAND_LOG = 100;
/** Nenhuma gravação passa disso (o mesmo teto da duração em routes/recordings.ts). */
const MAX_TAPE = 6 * 3_600_000;
/** Quanto tempo a mão de quem caiu fica guardada esperando a pessoa voltar. */
export const HAND_GRACE = 3 * 60_000;
const MAX_PINNED = 12;
const MAX_TITLE = 80;
const SLOW = new Set([0, 5, 10, 30, 60]);
const COLORS = new Set(["cream", "mustard", "coral", "sage", "sky", "lilac"]);
const EMOJI = new Set<string>(CHAT_EMOJI);
const REACTION_IDS = new Set<string>(REACTIONS.map((r) => r.id));

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.5);

export class RoomCore {
  peers = new Map<Id, Peer>();
  chat: ChatMessage[] = [];
  state: RoomState;
  /** Última mensagem de cada pessoa, pro modo lento. */
  private saidAt = new Map<Id, number>();
  /** Contra spam de emoji: por pessoa (não por aba), pra abrir duas abas não dobrar o limite. */
  private reacts = new Limiter(REACT_LIMIT);
  private chatReacts = new Limiter(CHAT_REACT_LIMIT);

  private nudged = 0;

  constructor(
    title: string,
    hostIds: Id[],
    private hooks: CoreHooks,
    restored?: { state?: RoomState; chat?: ChatMessage[] },
  ) {
    this.state = {
      title,
      hostIds,
      presentation: null,
      lineup: [],
      board: null,
      poll: null,
      spotlight: null,
      recording: null,
      focus: null,
      handOrder: [],
      raised: [],
      handLog: [],
      pinned: [],
      featured: null,
      chatMode: "open",
      slow: 0,
      pix: false,
      alert: null,
      sponsor: null,
      music: null,
      padVolume: 0.8,
      scene: null,
      fx: null,
      ...restored?.state,
    };
    // Estados salvos antes desses campos existirem voltam sem eles.
    this.state.handOrder ??= [];
    this.state.raised ??= [];
    this.state.handLog ??= [];
    this.state.pinned ??= [];
    this.state.featured ??= null;
    this.state.chatMode ??= "open";
    this.state.slow ??= 0;
    this.state.pix ??= false;
    this.state.alert ??= null;
    this.state.sponsor ??= null;
    this.state.music ??= null;
    this.state.padVolume ??= 0.8;
    this.state.scene ??= null;
    this.state.fx ??= null;
    // Quem gravava saiu sem parar: a marca não pode ficar presa, senão a próxima call não grava.
    if (this.state.recording && hooks.now() - this.state.recording.since > MAX_TAPE) this.state.recording = null;
    // As chamadas do biip pro Pix são do momento: não voltam quando a sala reinicia (e somem as do timer antigo).
    this.chat = (restored?.chat ?? []).filter((m) => !m.nudge);
  }

  isHost(user: PublicUser) {
    return hosts(user, this.state);
  }

  connect(peerId: Id, user: PublicUser, badges: Badge[] = []): Out[] {
    const peer: Peer = {
      id: peerId,
      user,
      tracks: {},
      mic: false,
      cam: false,
      sharing: false,
      hand: null,
      status: null,
      joinedAt: this.hooks.now(),
      badges,
    };
    this.peers.set(peerId, peer);
    const back = this.restoreHand(peer);
    // Sala reaberta do estado salvo (deploy): começa a contar o prazo de quem ainda não voltou.
    if (!back && this.state.raised.some((r) => r.gone === null)) this.syncHands();
    return [
      {
        to: peerId,
        message: { t: "welcome", self: peerId, peers: [...this.peers.values()], state: this.state, chat: this.chat.slice(-80) },
      },
      { to: "others", except: peerId, message: { t: "peer:join", peer } },
      ...(back ? [this.stateOut()] : []),
    ];
  }

  /**
   * Voltou antes de o servidor notar a queda: o lugar ainda é dele, segue com o mesmo peer (mão, pin,
   * palco, gravação). O keeper só chama com peer presente e do mesmo usuário.
   */
  resume(peerId: Id, user: PublicUser, badges: Badge[] = []): Out[] {
    const peer = this.peers.get(peerId);
    if (!peer) return this.connect(peerId, user, badges);
    if (peer.user.id !== user.id) return [];
    peer.user = user;
    peer.badges = badges;
    return [
      {
        to: peerId,
        message: { t: "welcome", self: peerId, peers: [...this.peers.values()], state: this.state, chat: this.chat.slice(-80) },
      },
      this.update(peer),
    ];
  }

  /** Pix pago (ou a moderação mandou de novo pra tela): vira o alerta da sala. O dado vem do servidor, não de cliente. */
  donated(donation: Donation, announce: boolean): Out[] {
    this.state.alert = { ...donation, shownAt: this.hooks.now() };
    if (donation.kind === "sponsor" && announce)
      this.state.sponsor = { ...donation, banner: null, until: this.hooks.now() + (donation.minutes ?? 5) * 60_000 };
    const out: Out[] = [];
    if (announce) {
      const value = (donation.amount / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      const what =
        donation.kind === "pitch"
          ? "pra fazer um pitch na call"
          : donation.kind === "sponsor"
            ? `e virou sponsor da call com ${donation.message}`
            : `com a pergunta: ${donation.message}`;
      out.push(this.system(`💸 ${donation.name} mandou ${value} ${what}`.slice(0, MAX_TEXT), { ...donation, banner: null }));
    }
    out.push(this.stateOut());
    return out;
  }

  private nudge(): Out[] {
    const pick = NUDGES[this.nudged++ % NUDGES.length];
    const message: ChatMessage = {
      id: this.hooks.id(),
      from: { ...BIIP, pose: pick.pose },
      text: pick.text,
      at: this.hooks.now(),
      kind: "system",
      nudge: true,
    };
    this.pushChat(message);
    return [{ to: "all", message: { t: "chat", message } }];
  }

  emptied(): Out[] {
    if (this.peers.size || !this.state.sponsor) return [];
    this.state.sponsor = null;
    return [this.stateOut()];
  }

  /** Voltou (conexão nova depois de cair ou de um deploy): devolve a mão levantada e o lugar na fila. */
  private restoreHand(peer: Peer): boolean {
    const now = this.hooks.now();
    this.state.raised = this.state.raised.filter((r) => r.gone === null || now - r.gone <= HAND_GRACE);
    const mine = this.state.raised.find((r) => r.userId === peer.user.id);
    const other = [...this.peers.values()].some((p) => p !== peer && p.user.id === peer.user.id && p.hand !== null);
    if (!mine || other) return false;
    mine.gone = null;
    peer.hand = mine.at;
    this.syncHands();
    return true;
  }

  /**
   * A ordem da fila (handOrder, em peer ids) sai da fila por pessoa. Quem tem mão guardada mas não está
   * na sala (caiu, ou o servidor reiniciou e ainda não voltou) começa a contar o prazo pra voltar.
   */
  private syncHands() {
    const now = this.hooks.now();
    const raisedBy = new Map<Id, Id>();
    for (const p of this.peers.values()) if (p.hand !== null && !raisedBy.has(p.user.id)) raisedBy.set(p.user.id, p.id);
    for (const r of this.state.raised) if (r.gone === null && !raisedBy.has(r.userId)) r.gone = now;
    this.state.handOrder = this.state.raised.flatMap((r) => raisedBy.get(r.userId) ?? []);
  }

  disconnect(peerId: Id): Out[] {
    const leaving = this.peers.get(peerId);
    if (!this.peers.delete(peerId)) return [];
    const out: Out[] = [{ to: "all", message: { t: "peer:leave", id: peerId } }];
    const held = this.state.handOrder.includes(peerId) || this.state.pinned.includes(peerId);
    // Caiu com a mão levantada: a mão fica guardada (HAND_GRACE) esperando a pessoa voltar.
    if (leaving?.hand !== null) this.syncHands();
    else this.state.handOrder = this.state.handOrder.filter((id) => id !== peerId);
    this.state.pinned = this.state.pinned.filter((id) => id !== peerId);
    if (this.state.spotlight === peerId) {
      this.state.spotlight = null;
      out.push(this.stateOut());
    } else if (held) {
      out.push(this.stateOut());
    }
    return out;
  }

  seed(entries: RoomState["lineup"], drop: Iterable<Id>): Out[] {
    const gone = new Set(drop);
    const fresh = new Set(entries.map((e) => e.user.id));
    const live = this.state.presentation?.presenter.id;
    this.state.lineup = [
      ...entries.filter((e) => e.user.id !== live),
      ...this.state.lineup.filter((l) => !gone.has(l.user.id) && !fresh.has(l.user.id)),
    ];
    return [this.stateOut()];
  }

  private stateOut(): Out {
    return { to: "all", message: { t: "state", state: this.state } };
  }

  private update(peer: Peer): Out {
    return { to: "all", message: { t: "peer:update", peer } };
  }

  private system(text: string, donation?: Donation): Out {
    const message: ChatMessage = {
      id: this.hooks.id(),
      from: SYSTEM,
      text,
      at: this.hooks.now(),
      kind: "system",
      ...(donation && { donation }),
    };
    this.pushChat(message);
    return { to: "all", message: { t: "chat", message } };
  }

  private pushChat(m: ChatMessage) {
    this.chat.push(m);
    if (this.chat.length > MAX_CHAT) this.chat.splice(0, this.chat.length - MAX_CHAT);
  }

  private markHand(peer: Peer, up: boolean, at: number) {
    this.state.handLog.push({ user: peer.user, up, at });
    if (this.state.handLog.length > MAX_HAND_LOG) this.state.handLog.splice(0, this.state.handLog.length - MAX_HAND_LOG);
    const queued = this.state.raised.some((r) => r.userId === peer.user.id);
    if (up && !queued) this.state.raised.push({ userId: peer.user.id, at, gone: null });
    if (!up) this.state.raised = this.state.raised.filter((r) => r.userId !== peer.user.id);
    this.syncHands();
  }

  private startPitch(user: PublicUser, seconds: number): Out[] {
    const out: Out[] = [];
    if (this.state.presentation) out.push(...this.endPitch());
    this.state.presentation = {
      presenter: user,
      project: this.state.lineup.find((l) => l.user.id === user.id)?.project ?? this.hooks.projectOf(user.id),
      startedAt: this.hooks.now(),
      seconds: Math.max(60, Math.min(1800, seconds)),
      votes: {},
    };
    this.state.lineup = this.state.lineup.filter((l) => l.user.id !== user.id);
    const peer = [...this.peers.values()].find((p) => p.user.id === user.id);
    this.state.spotlight = peer?.id ?? this.state.spotlight;
    if (peer && peer.hand !== null) {
      peer.hand = null;
      this.markHand(peer, false, this.hooks.now());
      out.push(this.update(peer));
    }
    out.push(
      this.system(`${user.name} está apresentando${this.state.presentation.project ? ` o ${this.state.presentation.project.name}` : ""}`),
      this.stateOut(),
    );
    return out;
  }

  private endPitch(): Out[] {
    const p = this.state.presentation;
    if (!p) return [];
    this.hooks.onPitchEnd?.({ presenterId: p.presenter.id, projectId: p.project?.id ?? null, votes: p.votes });
    this.state.presentation = null;
    this.state.spotlight = null;
    const n = Object.keys(p.votes).length;
    return [this.system(`${p.presenter.name} terminou${n ? `: ${n} ${n === 1 ? "voto" : "votos"}` : ""}`)];
  }

  /**
   * Mensagem no chat — de quem está na call (`inCall`) ou de quem só está assistindo (logado).
   * A moderação decide quem fala: chat pausado, só quem está na call, modo lento. Host fala sempre.
   */
  say(user: PublicUser, badges: Badge[], raw: string, replyTo?: Id, inCall = false): Out[] {
    const text = String(raw ?? "")
      .trim()
      .slice(0, MAX_TEXT);
    if (!text) return [];
    const now = this.hooks.now();
    if (!this.isHost(user)) {
      if (this.state.chatMode === "off" || (this.state.chatMode === "call" && !inCall)) return [];
      const last = this.saidAt.get(user.id);
      if (this.state.slow && last !== undefined && now - last < this.state.slow * 1000) return [];
    }
    this.saidAt.set(user.id, now);
    const quoted = replyTo ? this.chat.find((m) => m.id === replyTo && m.kind !== "system") : null;
    const message: ChatMessage = {
      id: this.hooks.id(),
      from: user,
      text,
      at: now,
      kind: "text",
      badges: badges.length ? badges : undefined,
      replyTo: quoted ? { id: quoted.id, name: quoted.from.name, text: quoted.text.slice(0, 120) } : undefined,
    };
    this.pushChat(message);
    return [{ to: "all", message: { t: "chat", message } }];
  }

  receive(peerId: Id, msg: ClientMessage): Out[] {
    const peer = this.peers.get(peerId);
    if (!peer) return [];
    const host = this.isHost(peer.user);
    const now = this.hooks.now();

    switch (msg.t) {
      case "ping":
        return [{ to: peerId, message: { t: "pong" } }];
      case "join":
        peer.mic = !!msg.mic;
        peer.cam = !!msg.cam;
        return [this.update(peer)];
      case "tracks":
        peer.tracks = msg.tracks ?? {};
        return [this.update(peer)];
      case "state":
        if (msg.mic !== undefined) peer.mic = msg.mic;
        if (msg.cam !== undefined) peer.cam = msg.cam;
        if (msg.sharing !== undefined) peer.sharing = msg.sharing;
        return [this.update(peer)];
      case "hand":
        peer.hand = msg.up ? now : null;
        this.markHand(peer, msg.up, now);
        return [this.update(peer), this.stateOut()];
      case "lineup:me": {
        const { lineup, presentation } = this.state;
        const queued = lineup.some((l) => l.user.id === peer.user.id);
        if (queued === !!msg.on || (msg.on && presentation?.presenter.id === peer.user.id)) return [];
        this.state.lineup = msg.on
          ? [...lineup, { user: peer.user, project: this.hooks.projectOf(peer.user.id) }]
          : lineup.filter((l) => l.user.id !== peer.user.id);
        return [this.stateOut()];
      }
      case "chat":
        return this.say(peer.user, peer.badges ?? [], msg.text, msg.replyTo, true);
      case "chat:react": {
        if (!EMOJI.has(msg.emoji)) return [];
        if (!this.chatReacts.take(peer.user.id, this.hooks.now())) return [];
        const message = this.chat.find((m) => m.id === msg.id && m.kind !== "system");
        if (!message) return [];
        const reactions = (message.reactions ??= {});
        const who = reactions[msg.emoji] ?? [];
        reactions[msg.emoji] = who.includes(peer.user.id) ? who.filter((id) => id !== peer.user.id) : [...who, peer.user.id];
        if (!reactions[msg.emoji].length) delete reactions[msg.emoji];
        return [{ to: "all", message: { t: "chat:update", message } }];
      }
      case "react":
        if (!REACTION_IDS.has(msg.reaction) || !this.reacts.take(peer.user.id, this.hooks.now())) return [];
        return [{ to: "all", message: { t: "react", peerId, reaction: msg.reaction } }];
      case "vote": {
        const p = this.state.presentation;
        if (!p || p.presenter.id === peer.user.id) return [];
        const stars = Math.round(msg.stars);
        if (stars < 1 || stars > 5) return [];
        p.votes[peer.user.id] = stars;
        return [this.stateOut()];
      }
      case "note:add": {
        const b = this.state.board;
        const text = String(msg.text ?? "")
          .trim()
          .slice(0, MAX_NOTE);
        if (!b?.open || !text) return [];
        const note: BoardNote = {
          id: this.hooks.id(),
          text,
          by: peer.user,
          color: COLORS.has(msg.color) ? msg.color : "cream",
          x: clamp01(msg.x),
          y: clamp01(msg.y),
          votes: [],
          at: now,
        };
        b.notes.push(note);
        return [this.stateOut()];
      }
      case "note:move": {
        const note = this.state.board?.notes.find((n) => n.id === msg.id);
        if (!note || (note.by.id !== peer.user.id && !host)) return [];
        note.x = clamp01(msg.x);
        note.y = clamp01(msg.y);
        return [this.stateOut()];
      }
      case "note:vote": {
        const note = this.state.board?.notes.find((n) => n.id === msg.id);
        if (!note) return [];
        const at = note.votes.indexOf(peer.user.id);
        if (at >= 0) note.votes.splice(at, 1);
        else note.votes.push(peer.user.id);
        return [this.stateOut()];
      }
      case "note:remove": {
        const b = this.state.board;
        const note = b?.notes.find((n) => n.id === msg.id);
        if (!b || !note || (note.by.id !== peer.user.id && !host)) return [];
        b.notes = b.notes.filter((n) => n.id !== msg.id);
        return [this.stateOut()];
      }
      case "status":
        peer.status =
          String(msg.text ?? "")
            .trim()
            .slice(0, MAX_STATUS) || null;
        return [this.update(peer)];
      case "focus:start": {
        const minutes = Math.round(msg.minutes);
        const rest = Math.round(msg.rest);
        if (!(minutes >= 5 && minutes <= 120 && rest >= 1 && rest <= 30)) return [];
        this.state.focus = { startedAt: now, minutes, rest };
        return [this.system(`${peer.user.name.split(" ")[0]} começou ${minutes} min de foco. shhh`), this.stateOut()];
      }
      case "focus:stop":
        if (!this.state.focus) return [];
        this.state.focus = null;
        return [this.stateOut()];
      case "poll:answer": {
        const poll = this.state.poll;
        if (!poll?.open || msg.option < 0 || msg.option >= poll.options.length) return [];
        poll.answers[peer.user.id] = msg.option;
        return [this.stateOut()];
      }
    }

    if (!host) return [];
    return this.moderate(peer.user, peerId, msg);
  }

  /** Comando da moderação vindo de fora da call (o painel aberto em outra aba). */
  command(user: PublicUser, msg: ClientMessage): Out[] {
    if (!this.isHost(user)) return [];
    return this.moderate(user, null, msg);
  }

  private moderate(user: PublicUser, peerId: Id | null, msg: ClientMessage): Out[] {
    const now = this.hooks.now();
    switch (msg.t) {
      case "present:start": {
        const who =
          [...this.peers.values()].find((p) => p.user.id === msg.userId)?.user ??
          this.state.lineup.find((l) => l.user.id === msg.userId)?.user;
        return who ? this.startPitch(who, msg.seconds) : [];
      }
      case "present:next": {
        const next = this.state.lineup[0];
        if (!next) return [...this.endPitch(), this.stateOut()];
        return this.startPitch(next.user, this.state.presentation?.seconds ?? 300);
      }
      case "present:end":
        return [...this.endPitch(), this.stateOut()];
      case "lineup:set": {
        const known = new Map<Id, PublicUser>();
        for (const p of this.peers.values()) known.set(p.user.id, p.user);
        for (const l of this.state.lineup) known.set(l.user.id, l.user);
        const before = new Map(this.state.lineup.map((l) => [l.user.id, l.project]));
        this.state.lineup = msg.userIds.flatMap((id) => {
          const user = known.get(id);
          return user ? [{ user, project: before.get(id) ?? this.hooks.projectOf(id) }] : [];
        });
        return [this.stateOut()];
      }
      case "board:open": {
        const board: Board = this.state.board ?? { title: "", open: true, notes: [] };
        board.title =
          String(msg.title ?? "")
            .trim()
            .slice(0, 80) || "quadro de ideias";
        board.open = true;
        this.state.board = board;
        return [this.system(`quadro aberto: ${board.title}`), this.stateOut()];
      }
      case "board:close":
        if (this.state.board) this.state.board.open = false;
        return [this.stateOut()];
      case "poll:open": {
        const options = (msg.options ?? [])
          .map((o) => String(o).trim().slice(0, 60))
          .filter(Boolean)
          .slice(0, 6);
        const question = String(msg.question ?? "")
          .trim()
          .slice(0, 140);
        if (!question || options.length < 2) return [];
        const poll: Poll = { id: this.hooks.id(), question, options, answers: {}, open: true };
        this.state.poll = poll;
        return [this.system(`enquete: ${question}`), this.stateOut()];
      }
      case "poll:close":
        if (this.state.poll) this.state.poll.open = false;
        return [this.stateOut()];
      case "poll:clear":
        this.state.poll = null;
        return [this.stateOut()];
      case "spotlight":
        this.state.spotlight = msg.peerId && this.peers.has(msg.peerId) ? msg.peerId : null;
        return [this.stateOut()];
      case "record":
        // Gravar depende do navegador de quem está na call: o painel de fora não grava.
        if (!peerId) return [];
        this.state.recording = msg.on ? { by: peerId, since: now } : null;
        this.hooks.onRecord?.(msg.on, peerId);
        return [this.system(msg.on ? "gravação começou" : "gravação parou: salvando"), this.stateOut()];
      case "lower": {
        const target = this.peers.get(msg.peerId);
        if (!target || target.hand === null) return [];
        target.hand = null;
        this.markHand(target, false, now);
        return [this.update(target), this.stateOut()];
      }
      case "hands:order": {
        // A moderação reordena quem está na sala; quem caiu e ainda pode voltar segue depois, na ordem que estava.
        const users = msg.peerIds.flatMap((id) => {
          const p = this.peers.get(id);
          return p && p.hand !== null ? [p.user.id] : [];
        });
        const spot = (r: RoomState["raised"][number]) => {
          const i = users.indexOf(r.userId);
          return i === -1 ? users.length : i;
        };
        this.state.raised = this.state.raised
          .map((r, i) => ({ r, i }))
          .sort((a, b) => spot(a.r) - spot(b.r) || a.i - b.i)
          .map(({ r }) => r);
        this.syncHands();
        return [this.stateOut()];
      }
      case "feature": {
        this.state.featured = msg.id ? (this.chat.find((m) => m.id === msg.id && m.kind !== "system") ?? null) : null;
        return [this.stateOut()];
      }
      case "pin": {
        const pinned = this.state.pinned.filter((id) => id !== msg.peerId);
        if (msg.on && this.peers.has(msg.peerId) && pinned.length < MAX_PINNED) pinned.push(msg.peerId);
        this.state.pinned = pinned;
        return [this.stateOut()];
      }
      case "mute": {
        const target = this.peers.get(msg.peerId);
        if (!target || this.isHost(target.user) || !target.mic) return [];
        target.mic = false;
        return [{ to: msg.peerId, message: { t: "mute" } }, this.update(target)];
      }
      case "kick": {
        const target = this.peers.get(msg.peerId);
        if (!target || this.isHost(target.user)) return [];
        return [this.system(`${target.user.name} foi removido da sala`), { to: msg.peerId, message: { t: "kicked", reason: "kick" } }];
      }
      case "ban": {
        // Banir vale pro club inteiro: é da staff. O dono da sala tira da call (kick) e silencia, mas não bane.
        if (user.role === "member") return [];
        const targets = [...this.peers.values()].filter((p) => p.user.id === msg.userId);
        if (!targets.length || targets.some((p) => this.isHost(p.user))) return [];
        this.hooks.onBan?.(msg.userId, user.id);
        return [
          this.system(`${targets[0].user.name} foi banido da sala`),
          ...targets.map((p): Out => ({ to: p.id, message: { t: "kicked", reason: "ban" } })),
        ];
      }
      case "end": {
        this.state.sponsor = null;
        const out = this.endPitch();
        this.hooks.onEnd?.();
        return [...out, { to: "all", message: { t: "ended", recordingId: null } }];
      }
      case "title": {
        const title = String(msg.title ?? "")
          .trim()
          .slice(0, MAX_TITLE);
        if (!title || title === this.state.title) return [];
        this.state.title = title;
        this.hooks.onTitle?.(title);
        return [this.system(`novo tema da sala: ${title}`), this.stateOut()];
      }
      case "announce": {
        const text = String(msg.text ?? "")
          .trim()
          .slice(0, MAX_TEXT);
        if (!text) return [];
        return [this.system(`📣 ${text}`), { to: "all", message: { t: "notice", text } }];
      }
      case "chat:mode": {
        if (!["open", "call", "off"].includes(msg.mode) || msg.mode === this.state.chatMode) return [];
        this.state.chatMode = msg.mode;
        const said = {
          open: "chat aberto pra todo mundo do club",
          call: "chat só pra quem está na call",
          off: "chat pausado pela moderação",
        };
        return [this.system(said[msg.mode]), this.stateOut()];
      }
      case "chat:slow": {
        const seconds = Math.round(msg.seconds);
        if (!SLOW.has(seconds) || seconds === this.state.slow) return [];
        this.state.slow = seconds;
        return [this.system(seconds ? `modo lento: uma mensagem a cada ${seconds}s` : "modo lento desligado"), this.stateOut()];
      }
      case "chat:delete": {
        const at = this.chat.findIndex((m) => m.id === msg.id && m.kind !== "system");
        if (at < 0) return [];
        this.chat.splice(at, 1);
        const out: Out[] = [{ to: "all", message: { t: "chat:remove", id: msg.id } }];
        if (this.state.featured?.id === msg.id) {
          this.state.featured = null;
          out.push(this.stateOut());
        }
        return out;
      }
      case "mute:all": {
        const muted = [...this.peers.values()].filter((p) => p.mic && !this.isHost(p.user));
        if (!muted.length) return [];
        return [
          ...muted.flatMap((p): Out[] => {
            p.mic = false;
            return [{ to: p.id, message: { t: "mute" } }, this.update(p)];
          }),
          this.system("a moderação silenciou todo mundo"),
        ];
      }
      case "record:ask": {
        const rec = this.state.recording;
        if (msg.action === "start") {
          if (rec) return [];
          // Quem pediu grava, se estiver na call; senão, o primeiro host que estiver.
          const own = peerId ? this.peers.get(peerId) : undefined;
          const by = own ?? [...this.peers.values()].find((p) => this.isHost(p.user));
          return by ? [{ to: by.id, message: { t: "record:do", action: "start" } }] : [];
        }
        if (!rec) return [];
        if (!this.peers.has(rec.by)) {
          // Não tem mais navegador gravando: só falta tirar a marca.
          if (msg.action !== "stop") return [];
          this.state.recording = null;
          this.hooks.onRecord?.(false, rec.by);
          return [this.system("gravação parou"), this.stateOut()];
        }
        if ((msg.action === "pause" && rec.paused) || (msg.action === "resume" && !rec.paused)) return [];
        return [{ to: rec.by, message: { t: "record:do", action: msg.action } }];
      }
      case "record:pause": {
        const rec = this.state.recording;
        if (!rec || rec.by !== peerId || !!rec.paused === msg.paused) return [];
        rec.paused = msg.paused;
        return [this.system(msg.paused ? "gravação pausada" : "gravação retomada"), this.stateOut()];
      }
      case "music": {
        const cur = this.state.music;
        const track = msg.track ?? cur?.track;
        if (!track || !(TRACK_IDS.has(track) || /^upload:\/api\/uploads\/music\/[\w.-]+$/.test(track))) return [];
        const volume = msg.volume === undefined ? (cur?.volume ?? 0.35) : clamp01(msg.volume);
        const playing = msg.playing ?? cur?.playing ?? true;
        // Trocou de faixa ou deu play de novo: recomeça do início pra todo mundo.
        const restart = !cur || track !== cur.track || (playing && !cur.playing);
        this.state.music = { track, playing, volume, since: restart ? now : cur.since };
        return [this.stateOut()];
      }
      case "pad:volume": {
        this.state.padVolume = clamp01(msg.volume);
        return [this.stateOut()];
      }
      case "pad": {
        if (!PAD_IDS.has(msg.id)) return [];
        return [{ to: "all", message: { t: "pad", id: msg.id, on: !!msg.on } }];
      }
      case "scene": {
        if (msg.id !== null && !SCENES.some((x) => x.id === msg.id)) return [];
        this.state.scene = msg.id ? { id: msg.id, since: now } : null;
        return [this.stateOut()];
      }
      case "fx": {
        if (!FX.some((x) => x.id === msg.id)) return [];
        this.state.fx = { id: msg.id, at: now };
        return [this.stateOut()];
      }
      case "nudge":
        return this.nudge();
      case "pix:widget": {
        if (this.state.pix === !!msg.on) return [];
        this.state.pix = !!msg.on;
        return [this.stateOut()];
      }
      case "alert:clear": {
        if (!this.state.alert) return [];
        this.state.alert = null;
        return [this.stateOut()];
      }
      case "hands:clear": {
        const raised = [...this.peers.values()].filter((p) => p.hand !== null);
        this.state.raised = [];
        if (!raised.length) return [this.stateOut()];
        return [
          ...raised.map((p) => {
            p.hand = null;
            this.markHand(p, false, now);
            return this.update(p);
          }),
          this.stateOut(),
        ];
      }
    }
    return [];
  }
}

const SYSTEM: PublicUser = {
  id: "system",
  handle: "biipo",
  name: "biipo",
  avatarUrl: null,
  clay: "mustard",
  pose: "waving",
  role: "admin",
  bio: "",
  github: null,
};

const BIIP: PublicUser = {
  id: "biip",
  handle: "biip",
  name: "biip club",
  avatarUrl: "/biipo/logo-180.png",
  clay: "mustard",
  pose: "phone",
  role: "admin",
  bio: "",
  github: null,
};

const NUDGES: { pose: Pose; text: string }[] = [
  { pose: "phone", text: "Psiu! Pergunta entalada? Clica no Pix ou escaneia o QR e ela sobe na tela da call com o seu nome." },
  { pose: "celebrating", text: "Superchat liberado 💸 A partir de R$ 5 sua pergunta fura a fila e fica fixada aqui no chat por 1 minuto." },
  { pose: "magnifier", text: "Procurando um jeito de o host te notar? Spoiler: é o Pix. R$ 5 e sua pergunta aparece em destaque." },
  {
    pose: "thinking",
    text: "Tá com o pitch pronto no bolso? Por R$ 10 você pede pra subir no palco. É só clicar no Pix ou escanear o QR.",
  },
  { pose: "waving", text: "Oi, sou eu de novo 👋 Lembrete amigável: Pix aqui vira pergunta na tela. Não vira boleto, prometo." },
  { pose: "highfive", text: "Cada Pix ajuda a manter a call no ar e ainda põe sua pergunta no telão. Todo mundo ganha 🙌" },
  { pose: "writing", text: "Escreve a pergunta, manda o Pix e pronto: ela pula na tela. Mais fácil que fazer deploy na sexta." },
  { pose: "phone", text: "Seu projeto merece holofote? Pega o slot de sponsor: favicon e link na tela enquanto a call tá no ar." },
];

export const hosts = (user: Pick<PublicUser, "id" | "role">, state: Pick<RoomState, "hostIds">) =>
  user.role !== "member" || state.hostIds.includes(user.id);

export const handQueue = (peers: Iterable<Peer>, order: Id[] = []) => {
  const spot = (p: Peer) => {
    const i = order.indexOf(p.id);
    return i === -1 ? Number.MAX_SAFE_INTEGER : i;
  };
  return [...peers].filter((p) => p.hand !== null).sort((a, b) => spot(a) - spot(b) || (a.hand ?? 0) - (b.hand ?? 0));
};

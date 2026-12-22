import { DurableObject } from "cloudflare:workers";
import {
  dayStart,
  hosts,
  RoomCore,
  weekStart,
  type Badge,
  type ChatMessage,
  type Donation,
  type ClientMessage,
  type Id,
  type Out,
  type Peer,
  type Project,
  type PublicUser,
  type RoomState,
  type Seat,
} from "@connect/shared";
import type { Env } from "../env";
import { badgesOf, topOwners } from "../lib/badges";
import { id } from "../lib/ids";
import { mainProject } from "../lib/projects";
import { tell } from "../lib/notify";
import { finishEdition } from "../lib/platform";
import { lineupOf, loadSlots, nextStart, PITCHING, type EventRow } from "../lib/slots";

interface Meta {
  id: string;
  title: string;
  kind: string;
  hostIds: Id[];
}

interface Tag {
  peerId: Id;
  user: PublicUser;
  peer?: Peer;
}

/** Quem só assiste: não entra no core, não conta como presença; só fala no chat se for da moderação. */
interface Watcher {
  watcher: true;
  user: PublicUser | null;
  ip?: string;
  /** Quando entrou: sem nenhum ping depois disso, o socket conta como parado. */
  at?: number;
}

type Attachment = Tag | Watcher;

const isWatcher = (a: Attachment | null): a is Watcher => !!a && "watcher" in a;

interface Saved {
  meta: Meta;
  state: RoomState;
  chat: ChatMessage[];
}

interface Seeded {
  round: string;
  ids: Id[];
}

const FLEETING = new Set(["ping", "react", "pad"]);

const TOP_TTL = 5 * 60_000;

const PEER_ID = /^peer_[a-f0-9]{14}$/;

/** Teto de quem só assiste: por sala e por IP (um evento presencial divide o IP, então não é apertado). */
const WATCHERS_MAX = 1000;
const WATCHERS_PER_IP = 20;
/** A contagem de público vai junta, no máximo uma vez nesse intervalo, em vez de a cada entrada e saída. */
const AUDIENCE_EVERY = 2000;
/** O cliente pinga a cada 20 s: quem passa disso sem ping (uns 4 perdidos) está parado e sai. */
const IDLE = 90_000;
const SWEEP_EVERY = 60_000;
const STICKER_GRACE = 2 * 3_600_000;
/** Quem comanda a sala de fora (painel da moderação) manda no máximo isso por segundo. */
const WATCHER_MSGS_PER_SECOND = 10;

export class RoomKeeper extends DurableObject<Env> {
  private core: RoomCore | null = null;
  private meta: Meta | null = null;
  private projects = new Map<Id, Project | null>();
  private badges = new Map<Id, Badge[]>();
  private top: { ids: string[]; at: number } | null = null;
  private audienceTimer: ReturnType<typeof setTimeout> | null = null;
  /** Janela de 1 s de mensagens por socket de espectador (some com a hibernação, e tudo bem: recomeça do zero). */
  private watcherBurst = new WeakMap<WebSocket, { at: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // O ping de 20s responde sozinho, sem acordar o objeto.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(JSON.stringify({ t: "ping" }), JSON.stringify({ t: "pong" })));
    ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<Saved>("room");
      if (saved) this.boot(saved.meta, saved);
    });
  }

  private boot(meta: Meta, saved?: Pick<Saved, "state" | "chat">) {
    this.meta = meta;
    this.core = new RoomCore(meta.title, meta.hostIds, this.hooks(), saved);
    for (const ws of this.ctx.getWebSockets()) {
      const tag = ws.deserializeAttachment() as Attachment | null;
      if (tag && !isWatcher(tag) && tag.peer) this.core.peers.set(tag.peerId, tag.peer);
    }
  }

  private hooks() {
    return {
      projectOf: (userId: Id) => this.projects.get(userId) ?? null,
      id: () => id("m"),
      now: () => Date.now(),
      onPitchEnd: ({ presenterId, projectId, votes }: { presenterId: Id; projectId: Id | null; votes: Record<Id, number> }) => {
        const stars = Object.values(votes);
        this.ctx.waitUntil(
          this.env.DB.prepare(
            "INSERT INTO pitches (id, room_id, presenter_id, project_id, points, voters, at) VALUES (?, ?, ?, ?, ?, ?, ?)",
          )
            .bind(
              id("pi"),
              this.meta!.id,
              presenterId,
              projectId,
              stars.reduce((a, b) => a + b, 0),
              stars.length,
              Date.now(),
            )
            .run(),
        );
      },
      onRecord: (on: boolean) =>
        this.ctx.waitUntil(
          this.env.DB.prepare("UPDATE rooms SET recording = ? WHERE id = ?")
            .bind(on ? 1 : 0, this.meta!.id)
            .run(),
        ),
      onEnd: () =>
        this.ctx.waitUntil(
          Promise.all([
            this.env.DB.prepare("UPDATE rooms SET live = 0, recording = 0, count = 0, people = '[]' WHERE id = ?")
              .bind(this.meta!.id)
              .run(),
            // Encerrou de dentro da call: a edição de hoje acaba junto.
            finishEdition(this.env.DB, this.meta!.id),
          ]),
        ),
      onTitle: (title: string) => {
        this.meta!.title = title;
        this.ctx.waitUntil(this.env.DB.prepare("UPDATE rooms SET title = ? WHERE id = ?").bind(title, this.meta!.id).run());
      },
      onBan: (userId: Id, byId: Id) =>
        this.ctx.waitUntil(
          this.env.DB.prepare("INSERT OR REPLACE INTO bans (user_id, by_id, at, room_id) VALUES (?, ?, ?, ?)")
            .bind(userId, byId, Date.now(), this.meta!.id)
            .run(),
        ),
    };
  }

  private async seed(again: boolean) {
    if (!this.core || !this.meta || !PITCHING.has(this.meta.kind)) return;
    const event = await this.env.DB.prepare("SELECT e.* FROM events e JOIN rooms r ON r.event_id = e.id WHERE r.id = ?")
      .bind(this.meta.id)
      .first<EventRow>();
    if (!event) return;
    const at = nextStart(event);
    const round = `${event.id}:${at}`;
    const last = await this.ctx.storage.get<Seeded>("seeded");
    if (!again && last?.round === round) return;
    const done = await this.env.DB.prepare("SELECT DISTINCT presenter_id AS id FROM pitches WHERE room_id = ? AND at >= ?")
      .bind(this.meta.id, at - 3_600_000)
      .all<{ id: string }>();
    const presented = new Set(done.results.map((r) => r.id));
    const entries = lineupOf(await loadSlots(this.env.DB, "", event.id, at)).filter((l) => !presented.has(l.user.id));
    const drop = last?.round === round ? last.ids : this.core.state.lineup.map((l) => l.user.id);
    this.send(this.core.seed(entries, drop));
    await this.ctx.storage.put<Seeded>("seeded", { round, ids: entries.map((l) => l.user.id) });
    await this.save();
  }

  async fetch(request: Request) {
    if (new URL(request.url).pathname === "/lineup") {
      await this.seed(true);
      return new Response(null, { status: 204 });
    }
    // Sala fora do ar: leva todo mundo pra outra call. Quem tem o app novo troca sozinho; quem ficou com a
    // versão velha aberta (não entende "move") recebe "ended" logo depois e cai na home, que já mostra a outra sala.
    if (new URL(request.url).pathname === "/move") {
      const { to } = (await request.json()) as { to: Id };
      const open = this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.OPEN);
      if (!open.length) return new Response(null, { status: 204 });
      for (const ws of open)
        try {
          ws.send(JSON.stringify({ t: "move", roomId: to }));
        } catch {}
      this.ctx.waitUntil(
        new Promise((r) => setTimeout(r, 6000)).then(() => {
          for (const ws of this.ctx.getWebSockets())
            try {
              ws.send(JSON.stringify({ t: "ended", recordingId: null }));
              ws.close(1000, "a sala mudou");
            } catch {}
        }),
      );
      return new Response(null, { status: 204 });
    }
    // Comando da administração, de fora da sala: só o worker chama, já com o papel conferido.
    if (new URL(request.url).pathname === "/command") {
      const { user, msg } = (await request.json()) as { user: PublicUser; msg: ClientMessage };
      if (!this.core) return new Response(null, { status: 204 });
      this.send(this.core.command(user, msg));
      await this.save();
      if (msg.t === "end") for (const s of this.ctx.getWebSockets()) s.close(1000, "a sala fechou");
      return new Response(null, { status: 204 });
    }
    // Pix pago no /donate (ou mandado de novo pela moderação): só o worker chama, com o dado lido do D1.
    if (new URL(request.url).pathname === "/alert") {
      const { donation, announce, meta } = (await request.json()) as { donation: Donation; announce: boolean; meta: Meta };
      if (!this.core) this.boot(meta);
      this.send(this.core!.donated(donation, announce));
      await this.save();
      return new Response(null, { status: 204 });
    }
    if (request.headers.get("upgrade") !== "websocket") return new Response("só WebSocket aqui", { status: 426 });
    const meta = JSON.parse(decodeURIComponent(request.headers.get("x-connect-room")!)) as Meta;
    if (!this.core) this.boot(meta);
    // D1 fora do ar (ou no limite do plano) não pode impedir ninguém de entrar ou voltar pra call.
    await this.seed(false).catch((e) => console.error("seed", e));
    if (request.headers.get("x-connect-watch") === "1") return this.watch(request);
    const user = JSON.parse(decodeURIComponent(request.headers.get("x-connect-user")!)) as PublicUser;
    await this.lookup(user);

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const core = this.core!;
    // Reconexão: o cliente manda o peer que tinha. Só volta com o mesmo id se ele ainda está na sala e é
    // da mesma pessoa — id de quem já saiu é visível pra sala toda e não pode ser reaproveitado por outro.
    const prev = new URL(request.url).searchParams.get("peer");
    const back = !!prev && PEER_ID.test(prev) && core.peers.get(prev)?.user.id === user.id;
    const peerId = back ? prev : id("peer");
    // A conexão antiga pode ter ficado meio-aberta: fecha pra não sobrar tile fantasma.
    if (back) for (const s of this.holding(peerId)) s.close(1000, "reconectou");
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ peerId, user } satisfies Tag);
    const badges = this.badges.get(user.id) ?? [];
    this.send(back ? core.resume(peerId, user, badges) : core.connect(peerId, user, badges));
    this.remember(server, peerId);
    this.audience();
    await this.presence();

    this.ctx.waitUntil(
      this.env.DB.prepare("INSERT OR IGNORE INTO presence (user_id, day) VALUES (?, ?)").bind(user.id, dayStart().getTime()).run(),
    );
    if (meta.kind === "convidado") this.ctx.waitUntil(this.stamp([user.id]));
    if (meta.kind === "tersaas") {
      this.ctx.waitUntil(
        this.env.DB.prepare("INSERT OR IGNORE INTO attendance (user_id, week) VALUES (?, ?)").bind(user.id, weekStart().getTime()).run(),
      );
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  private async lookup(user: PublicUser) {
    try {
      if (!this.projects.has(user.id)) this.projects.set(user.id, await mainProject(this.env.DB, user.id));
      if (!this.badges.has(user.id)) {
        if (!this.top || Date.now() - this.top.at > TOP_TTL) this.top = { ids: await topOwners(this.env.DB), at: Date.now() };
        this.badges.set(user.id, await badgesOf(this.env.DB, user.id, this.top.ids));
      }
    } catch (e) {
      console.error("lookup", e);
    }
  }

  /** Sockets abertos de um peer (fora o que está fechando agora). */
  private holding(peerId: Id, except?: WebSocket) {
    return this.ctx.getWebSockets().filter((s) => {
      if (s === except || s.readyState !== WebSocket.OPEN) return false;
      const tag = s.deserializeAttachment() as Attachment | null;
      return !!tag && !isWatcher(tag) && tag.peerId === peerId;
    });
  }

  /** Espectador: recebe tudo que é pra sala inteira, mas não aparece nos tiles nem na presença. */
  private async watch(request: Request) {
    const raw = request.headers.get("x-connect-user");
    const user = raw ? (JSON.parse(decodeURIComponent(raw)) as PublicUser) : null;
    const ip = request.headers.get("cf-connecting-ip") ?? "local";
    const watchers = this.ctx
      .getWebSockets()
      .map((ws) => ws.deserializeAttachment() as Attachment | null)
      .filter((a): a is Watcher => isWatcher(a));
    // Staff passa sempre: precisa entrar pra moderar mesmo com a sala cheia.
    if (!user || user.role === "member") {
      if (watchers.length >= WATCHERS_MAX) return new Response("a sala está cheia de gente assistindo", { status: 429 });
      if (watchers.filter((w) => w.ip === ip).length >= WATCHERS_PER_IP)
        return new Response("muita gente assistindo desta rede", { status: 429 });
    }
    if (user) await this.lookup(user);
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ watcher: true, user, ip, at: Date.now() } satisfies Watcher);
    const sweep = Date.now() + SWEEP_EVERY;
    const next = await this.ctx.storage.getAlarm();
    if (next === null || next > sweep) await this.ctx.storage.setAlarm(sweep);
    const core = this.core!;
    server.send(JSON.stringify({ t: "welcome", self: "", peers: [...core.peers.values()], state: core.state, chat: core.chat.slice(-80) }));
    this.audience();
    return new Response(null, { status: 101, webSocket: client });
  }

  private audience() {
    if (this.audienceTimer) return;
    this.audienceTimer = setTimeout(() => {
      this.audienceTimer = null;
      // No webSocketClose a conexão que saiu ainda aparece na lista: só conta as abertas.
      const watching = this.ctx.getWebSockets().filter((ws) => ws.readyState === WebSocket.OPEN).length;
      this.send([{ to: "all", message: { t: "audience", watching } }]);
    }, AUDIENCE_EVERY);
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    const tag = ws.deserializeAttachment() as Attachment | null;
    if (!tag || !this.core || typeof data !== "string" || data.length > 16_000) return;
    let msg: ClientMessage;
    try {
      msg = JSON.parse(data) as ClientMessage;
    } catch {
      return;
    }
    if (isWatcher(tag)) {
      if (msg.t === "ping") return ws.send(JSON.stringify({ t: "pong" }));
      // De fora da call só a moderação fala no chat e comanda a sala (pelo painel em outra aba); quem só assiste
      // precisa entrar na call pra comentar. Mensagem de quem não modera nem chega a mexer no estado (nem no storage).
      if (!tag.user || !hosts(tag.user, this.core.state)) return;
      const now = Date.now();
      const burst = this.watcherBurst.get(ws);
      const window = burst && now - burst.at < 1000 ? burst : { at: now, n: 0 };
      if (++window.n > WATCHER_MSGS_PER_SECOND) return;
      this.watcherBurst.set(ws, window);
      this.send(
        msg.t === "chat"
          ? this.core.say(tag.user, this.badges.get(tag.user.id) ?? [], msg.text, msg.replyTo, false)
          : this.core.command(tag.user, msg),
      );
      // Pad é instantâneo (segura/solta): não vale gravar o estado da sala a cada toque.
      if (FLEETING.has(msg.t)) return;
      await this.save();
      if (msg.t === "end") for (const s of this.ctx.getWebSockets()) s.close(1000, "a sala fechou");
      return;
    }
    const nextUp = this.core.state.lineup[0]?.user.id;
    this.send(this.core.receive(tag.peerId, msg));
    this.remember(ws, tag.peerId);
    if (FLEETING.has(msg.t)) return;

    await this.save();
    if (msg.t === "status" || msg.t === "focus:start" || msg.t === "focus:stop") await this.presence();
    const now = this.core.state.lineup[0]?.user.id;
    if (now && now !== nextUp) {
      this.ctx.waitUntil(
        tell(this.env.DB, [now], {
          kind: "your-turn",
          title: "você é o próximo no palco",
          body: this.meta!.title,
          href: `/sala/${this.meta!.id}`,
        }),
      );
    }
    if (msg.t === "end") for (const s of this.ctx.getWebSockets()) s.close(1000, "a sala fechou");
  }

  private async stamp(userIds: string[]) {
    if (!this.meta || !userIds.length) return;
    const now = Date.now();
    const event = await this.env.DB.prepare(
      "SELECT e.id, e.starts_at, e.duration FROM rooms r JOIN events e ON e.id = r.event_id WHERE r.id = ?",
    )
      .bind(this.meta.id)
      .first<{ id: string; starts_at: number; duration: number }>();
    if (!event || now > event.starts_at + event.duration * 60_000 + STICKER_GRACE) return;
    if (now < event.starts_at) {
      const due = event.starts_at + 5_000;
      const next = await this.ctx.storage.getAlarm();
      await this.ctx.storage.put("stickerAt", due);
      if (next === null || next > due) await this.ctx.storage.setAlarm(due);
      return;
    }
    await this.env.DB.batch(
      userIds.map((u) =>
        this.env.DB.prepare("INSERT OR IGNORE INTO presence_stickers (user_id, event_id, at) VALUES (?, ?, ?)").bind(u, event.id, now),
      ),
    );
  }

  private present() {
    const ids = new Set<string>();
    for (const ws of this.ctx.getWebSockets()) {
      const tag = ws.deserializeAttachment() as Attachment | null;
      if (tag && !isWatcher(tag) && ws.readyState === WebSocket.OPEN) ids.add(tag.user.id);
    }
    return [...ids];
  }

  // O alarme não chama mais pro Pix (virou spam; agora só pelo painel). Ele só varre quem assiste parado:
  // o ping é respondido sozinho, sem acordar o objeto, então a última resposta automática diz se o socket vive.
  async alarm() {
    const now = Date.now();
    const stickerAt = await this.ctx.storage.get<number>("stickerAt");
    if (stickerAt && now >= stickerAt) {
      await this.ctx.storage.delete("stickerAt");
      await this.stamp(this.present());
    }
    let watching = 0;
    for (const ws of this.ctx.getWebSockets()) {
      const tag = ws.deserializeAttachment() as Attachment | null;
      if (!isWatcher(tag) || ws.readyState !== WebSocket.OPEN) continue;
      const pinged = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
      if (now - Math.max(pinged, tag.at ?? 0) > IDLE)
        try {
          ws.close(1000, "parado demais");
        } catch {}
      else watching++;
    }
    const pending = await this.ctx.storage.get<number>("stickerAt");
    const next = Math.min(watching ? now + SWEEP_EVERY : Infinity, pending ?? Infinity);
    if (next !== Infinity) await this.ctx.storage.setAlarm(next);
  }

  async webSocketClose(ws: WebSocket) {
    await this.leave(ws);
  }

  async webSocketError(ws: WebSocket) {
    await this.leave(ws);
  }

  private async leave(ws: WebSocket) {
    const tag = ws.deserializeAttachment() as Attachment | null;
    if (!tag || !this.core) return;
    if (isWatcher(tag)) return this.audience();
    // A conexão velha de quem já voltou fechou agora: o peer segue com o socket novo.
    if (this.holding(tag.peerId, ws).length) return this.audience();
    this.send([...this.core.disconnect(tag.peerId), ...this.core.emptied()]);
    this.audience();
    await this.save();
    await this.presence();
  }

  private remember(ws: WebSocket, peerId: Id) {
    const peer = this.core?.peers.get(peerId);
    if (peer) ws.serializeAttachment({ peerId, user: peer.user, peer } satisfies Tag);
  }

  private send(outs: Out[]) {
    const sockets = this.ctx.getWebSockets().map((ws) => ({ ws, tag: ws.deserializeAttachment() as Attachment | null }));
    // Mudou por ação de outra pessoa (abaixaram a mão, silenciaram): sem isso a versão antiga volta quando a sala acorda.
    const changed = new Set(outs.flatMap((o) => (o.message.t === "peer:update" ? [o.message.peer.id] : [])));
    for (const { ws, tag } of sockets) if (tag && !isWatcher(tag) && changed.has(tag.peerId)) this.remember(ws, tag.peerId);
    for (const o of outs) {
      const text = JSON.stringify(o.message);
      for (const { ws, tag } of sockets) {
        if (!tag) continue;
        // Espectador só ouve o que é da sala inteira; recado direto (mute, kick, welcome) é de quem está na call.
        if (isWatcher(tag)) {
          if (o.to === "all" || o.to === "others")
            try {
              ws.send(text);
            } catch {}
          continue;
        }
        if (o.to === "all" || (o.to === "others" && tag.peerId !== o.except) || o.to === tag.peerId) {
          try {
            ws.send(text);
            // Expulso ou banido: o aviso chega e a porta fecha na sequência.
            if (o.message.t === "kicked" && o.to === tag.peerId) ws.close(1000, "você foi removido da sala");
          } catch {}
        }
      }
    }
  }

  private save() {
    if (!this.core || !this.meta) return;
    return this.ctx.storage.put<Saved>("room", { meta: this.meta, state: this.core.state, chat: this.core.chat.slice(-80) });
  }

  private async presence() {
    if (!this.core || !this.meta) return;
    const seen = new Map<Id, Seat>();
    for (const p of this.core.peers.values()) if (!seen.has(p.user.id)) seen.set(p.user.id, { user: p.user, status: p.status });
    const seats = [...seen.values()];
    const live = seats.length > 0 ? 1 : 0;
    // Presença é vitrine: se o D1 falhar, a call segue (e o socket não fica preso sem resposta).
    await this.env.DB.prepare(
      "UPDATE rooms SET live = ?, count = ?, people = ?, focus = ?, started_at = CASE WHEN ? = 1 AND live = 0 THEN ? ELSE started_at END, updated_at = ? WHERE id = ?",
    )
      .bind(
        live,
        seats.length,
        JSON.stringify(seats.slice(0, 12)),
        this.core.state.focus ? JSON.stringify(this.core.state.focus) : null,
        live,
        Date.now(),
        Date.now(),
        this.meta.id,
      )
      .run()
      .catch((e) => console.error("presence", e));
  }
}

import { beforeEach, describe, expect, it } from "vitest";
import { handQueue, RoomCore, type Out } from "./room-core";
import { sponsorPrice, type Project, type PublicUser } from "./types";

const person = (id: string, role: PublicUser["role"] = "member"): PublicUser => ({
  id,
  handle: id,
  name: id[0].toUpperCase() + id.slice(1),
  avatarUrl: null,
  clay: "mustard",
  pose: "waving",
  role,
  bio: "",
  github: null,
});

const host = person("ana");
const guest = person("caio");
const other = person("bia");

let clock = 1_000;
let seq = 0;
let pitches: { presenterId: string; votes: Record<string, number> }[] = [];
let bans: { userId: string; byId: string }[] = [];
let room: RoomCore;

const types = (out: Out[]) => out.map((o) => o.message.t);

beforeEach(() => {
  clock = 1_000;
  seq = 0;
  pitches = [];
  bans = [];
  room = new RoomCore("terça de saas", [host.id], {
    projectOf: () => null,
    id: () => `m${++seq}`,
    now: () => clock,
    onPitchEnd: (p) => pitches.push(p),
    onBan: (userId, byId) => bans.push({ userId, byId }),
  });
  room.connect("p-ana", host);
  room.connect("p-caio", guest);
  room.connect("p-bia", other);
});

describe("connect", () => {
  it("welcomes the newcomer and tells everyone else", () => {
    const out = room.connect("p-new", person("rafa"));
    expect(out[0]).toMatchObject({ to: "p-new", message: { t: "welcome", self: "p-new" } });
    expect(out[1]).toMatchObject({ to: "others", except: "p-new", message: { t: "peer:join" } });
  });

  it("clears the spotlight when the spotlit peer leaves", () => {
    room.receive("p-ana", { t: "spotlight", peerId: "p-caio" });
    expect(room.state.spotlight).toBe("p-caio");
    expect(types(room.disconnect("p-caio"))).toEqual(["peer:leave", "state"]);
    expect(room.state.spotlight).toBeNull();
  });
});

describe("resume", () => {
  it("keeps the same peer (hand, spotlight) when the connection comes back", () => {
    room.receive("p-caio", { t: "hand", up: true });
    room.receive("p-ana", { t: "spotlight", peerId: "p-caio" });
    const out = room.resume("p-caio", guest);
    expect(out[0]).toMatchObject({ to: "p-caio", message: { t: "welcome", self: "p-caio" } });
    expect(out[1]).toMatchObject({ to: "all", message: { t: "peer:update", peer: { id: "p-caio" } } });
    expect(room.peers.get("p-caio")!.hand).not.toBeNull();
    expect(room.state.spotlight).toBe("p-caio");
    expect(room.peers.size).toBe(3);
  });

  it("joins again with the same id when the peer had already left", () => {
    room.disconnect("p-caio");
    const out = room.resume("p-caio", guest);
    expect(types(out)).toEqual(["welcome", "peer:join"]);
    expect(room.peers.get("p-caio")!.user.id).toBe(guest.id);
  });

  it("refuses to take over someone else's peer", () => {
    expect(room.resume("p-ana", guest)).toEqual([]);
    expect(room.peers.get("p-ana")!.user.id).toBe(host.id);
  });
});

describe("host only", () => {
  it("ignores stage commands from guests", () => {
    expect(room.receive("p-caio", { t: "present:start", userId: guest.id, seconds: 300 })).toEqual([]);
    expect(room.receive("p-caio", { t: "board:open", title: "ideias" })).toEqual([]);
    expect(room.state.presentation).toBeNull();
    expect(room.state.board).toBeNull();
  });

  it("treats admins as hosts in any room", () => {
    room.connect("p-root", person("root", "admin"));
    room.receive("p-root", { t: "board:open", title: "" });
    expect(room.state.board?.title).toBe("quadro de ideias");
  });

  it("treats moderators as hosts in any room", () => {
    room.connect("p-mod", person("mod", "moderator"));
    room.receive("p-mod", { t: "board:open", title: "" });
    expect(room.state.board?.title).toBe("quadro de ideias");
  });
});

describe("hands", () => {
  it("logs raises and lowers for the session", () => {
    room.receive("p-caio", { t: "hand", up: true });
    clock = 2_000;
    room.receive("p-caio", { t: "hand", up: false });
    expect(room.state.handLog).toEqual([
      { user: guest, up: true, at: 1_000 },
      { user: guest, up: false, at: 2_000 },
    ]);
  });

  it("lets a host reorder the queue, keeping unknown ids out", () => {
    room.receive("p-caio", { t: "hand", up: true });
    clock = 2_000;
    room.receive("p-bia", { t: "hand", up: true });
    room.receive("p-ana", { t: "hands:order", peerIds: ["p-bia", "ghost", "p-caio"] });
    expect(room.state.handOrder).toEqual(["p-bia", "p-caio"]);
    expect(handQueue(room.peers.values(), room.state.handOrder).map((p) => p.id)).toEqual(["p-bia", "p-caio"]);
  });

  it("falls back to raise time for hands outside the manual order", () => {
    room.receive("p-caio", { t: "hand", up: true });
    clock = 2_000;
    room.receive("p-bia", { t: "hand", up: true });
    expect(handQueue(room.peers.values(), ["p-bia"]).map((p) => p.id)).toEqual(["p-bia", "p-caio"]);
  });

  it("drops a lowered hand from the manual order", () => {
    room.receive("p-caio", { t: "hand", up: true });
    room.receive("p-bia", { t: "hand", up: true });
    room.receive("p-ana", { t: "hands:order", peerIds: ["p-bia", "p-caio"] });
    room.receive("p-ana", { t: "lower", peerId: "p-bia" });
    expect(room.state.handOrder).toEqual(["p-caio"]);
    expect(room.state.handLog.at(-1)).toMatchObject({ user: other, up: false });
  });
});

describe("moderation", () => {
  it("mutes a member and tells only them", () => {
    room.receive("p-caio", { t: "state", mic: true });
    const out = room.receive("p-ana", { t: "mute", peerId: "p-caio" });
    expect(out[0]).toMatchObject({ to: "p-caio", message: { t: "mute" } });
    expect(room.peers.get("p-caio")?.mic).toBe(false);
  });

  it("never mutes, kicks or bans a host", () => {
    room.connect("p-mod", person("mod", "moderator"));
    expect(room.receive("p-ana", { t: "mute", peerId: "p-mod" })).toEqual([]);
    expect(room.receive("p-ana", { t: "kick", peerId: "p-mod" })).toEqual([]);
    expect(room.receive("p-ana", { t: "ban", userId: "mod" })).toEqual([]);
  });

  it("ignores moderation commands from members", () => {
    expect(room.receive("p-caio", { t: "kick", peerId: "p-bia" })).toEqual([]);
    expect(room.receive("p-caio", { t: "ban", userId: other.id })).toEqual([]);
  });

  it("kicks with a system note and a private goodbye", () => {
    const out = room.receive("p-ana", { t: "kick", peerId: "p-caio" });
    expect(types(out)).toEqual(["chat", "kicked"]);
    expect(out[1]).toMatchObject({ to: "p-caio", message: { t: "kicked", reason: "kick" } });
  });

  it("bans every connection of the user and reports the ban", () => {
    room.connect("p-caio-2", guest);
    const staff = person("duda", "moderator");
    room.connect("p-mod", staff);
    const out = room.receive("p-mod", { t: "ban", userId: guest.id });
    expect(bans).toEqual([{ userId: guest.id, byId: staff.id }]);
    expect(out.filter((o) => o.message.t === "kicked").map((o) => o.to)).toEqual(["p-caio", "p-caio-2"]);
  });

  it("dono da sala que não é staff tira da call, mas não bane do club", () => {
    expect(host.role).toBe("member");
    expect(room.receive("p-ana", { t: "ban", userId: guest.id })).toEqual([]);
    expect(bans).toEqual([]);
    expect(types(room.receive("p-ana", { t: "kick", peerId: "p-caio" }))).toEqual(["chat", "kicked"]);
  });

  it("pins and unpins someone to the first page", () => {
    room.receive("p-ana", { t: "pin", peerId: "p-caio", on: true });
    expect(room.state.pinned).toEqual(["p-caio"]);
    room.receive("p-ana", { t: "pin", peerId: "p-caio", on: false });
    expect(room.state.pinned).toEqual([]);
  });

  it("clears pins and manual order when the peer leaves", () => {
    room.receive("p-caio", { t: "hand", up: true });
    room.receive("p-ana", { t: "pin", peerId: "p-caio", on: true });
    room.receive("p-ana", { t: "hands:order", peerIds: ["p-caio"] });
    room.disconnect("p-caio");
    expect(room.state.pinned).toEqual([]);
    expect(room.state.handOrder).toEqual([]);
  });

  it("features a chat message over the grid and clears it", () => {
    room.receive("p-caio", { t: "chat", text: "lançei hoje!" });
    const id = room.chat.at(-1)!.id;
    room.receive("p-ana", { t: "feature", id });
    expect(room.state.featured?.text).toBe("lançei hoje!");
    room.receive("p-ana", { t: "feature", id: null });
    expect(room.state.featured).toBeNull();
  });
});

describe("pitch", () => {
  it("spotlights the presenter and lowers their hand", () => {
    room.receive("p-caio", { t: "hand", up: true });
    room.receive("p-ana", { t: "present:start", userId: guest.id, seconds: 300 });
    expect(room.state.presentation?.presenter.id).toBe(guest.id);
    expect(room.state.spotlight).toBe("p-caio");
    expect(room.peers.get("p-caio")?.hand).toBeNull();
  });

  it("keeps the timer between one and thirty minutes", () => {
    room.receive("p-ana", { t: "present:start", userId: guest.id, seconds: 5 });
    expect(room.state.presentation?.seconds).toBe(60);
    room.receive("p-ana", { t: "present:start", userId: guest.id, seconds: 99_999 });
    expect(room.state.presentation?.seconds).toBe(1800);
  });

  it("counts one vote per person and never the presenter's own", () => {
    room.receive("p-ana", { t: "present:start", userId: guest.id, seconds: 300 });
    room.receive("p-caio", { t: "vote", stars: 5 });
    room.receive("p-bia", { t: "vote", stars: 9 });
    room.receive("p-bia", { t: "vote", stars: 3 });
    room.receive("p-bia", { t: "vote", stars: 4 });
    expect(room.state.presentation?.votes).toEqual({ [other.id]: 4 });
  });

  it("reports the votes when the pitch ends", () => {
    room.receive("p-ana", { t: "present:start", userId: guest.id, seconds: 300 });
    room.receive("p-bia", { t: "vote", stars: 5 });
    room.receive("p-ana", { t: "present:end" });
    expect(pitches).toEqual([{ presenterId: guest.id, projectId: null, votes: { [other.id]: 5 } }]);
    expect(room.chat.at(-1)?.text).toBe("Caio terminou: 1 voto");
  });

  it("calls the next person in the lineup", () => {
    room.receive("p-ana", { t: "lineup:set", userIds: [other.id, guest.id, "ghost"] });
    expect(room.state.lineup.map((l) => l.user.id)).toEqual([other.id, guest.id]);
    room.receive("p-ana", { t: "present:next" });
    expect(room.state.presentation?.presenter.id).toBe(other.id);
    expect(room.state.lineup.map((l) => l.user.id)).toEqual([guest.id]);
  });
});

describe("board", () => {
  beforeEach(() => room.receive("p-ana", { t: "board:open", title: "o que travou?" }));

  it("clamps notes inside the board", () => {
    room.receive("p-caio", { t: "note:add", text: "  deploy  ", color: "sky", x: 4, y: Number.NaN });
    expect(room.state.board?.notes[0]).toMatchObject({ text: "deploy", color: "sky", x: 1, y: 0.5 });
  });

  it("toggles a vote", () => {
    room.receive("p-caio", { t: "note:add", text: "cobrança", color: "cream", x: 0.2, y: 0.2 });
    const id = room.state.board!.notes[0].id;
    room.receive("p-bia", { t: "note:vote", id });
    expect(room.state.board?.notes[0].votes).toEqual([other.id]);
    room.receive("p-bia", { t: "note:vote", id });
    expect(room.state.board?.notes[0].votes).toEqual([]);
  });

  it("lets only the author or a host remove a note", () => {
    room.receive("p-caio", { t: "note:add", text: "onboarding", color: "coral", x: 0.5, y: 0.5 });
    const id = room.state.board!.notes[0].id;
    expect(room.receive("p-bia", { t: "note:remove", id })).toEqual([]);
    room.receive("p-ana", { t: "note:remove", id });
    expect(room.state.board?.notes).toEqual([]);
  });
});

describe("poll", () => {
  it("drops empty options and ignores answers out of range", () => {
    room.receive("p-ana", { t: "poll:open", question: "cobrar por uso?", options: ["sim", " ", "não"] });
    expect(room.state.poll?.options).toEqual(["sim", "não"]);
    room.receive("p-caio", { t: "poll:answer", option: 7 });
    room.receive("p-bia", { t: "poll:answer", option: 1 });
    expect(room.state.poll?.answers).toEqual({ [other.id]: 1 });
  });

  it("only hosts take the poll off the screen", () => {
    room.receive("p-ana", { t: "poll:open", question: "cobrar por uso?", options: ["sim", "não"] });
    room.receive("p-ana", { t: "poll:close" });
    room.receive("p-bia", { t: "poll:clear" });
    expect(room.state.poll).not.toBeNull();
    room.receive("p-ana", { t: "poll:clear" });
    expect(room.state.poll).toBeNull();
  });
});

describe("focus", () => {
  it("only accepts sane pomodoros", () => {
    expect(room.receive("p-caio", { t: "focus:start", minutes: 2, rest: 5 })).toEqual([]);
    room.receive("p-caio", { t: "focus:start", minutes: 25, rest: 5 });
    expect(room.state.focus).toEqual({ startedAt: clock, minutes: 25, rest: 5 });
  });
});

describe("chat", () => {
  it("trims, ignores blanks and keeps the last 200 messages", () => {
    expect(room.receive("p-caio", { t: "chat", text: "   " })).toEqual([]);
    for (let i = 0; i < 205; i++) room.receive("p-caio", { t: "chat", text: `msg ${i}` });
    expect(room.chat).toHaveLength(200);
    expect(room.chat[0].text).toBe("msg 5");
  });

  it("quotes the replied message with a short excerpt", () => {
    room.receive("p-caio", { t: "chat", text: "alguém testou o checkout?" });
    const first = room.chat.at(-1)!;
    room.receive("p-bia", { t: "chat", text: "testei, funcionou", replyTo: first.id });
    expect(room.chat.at(-1)?.replyTo).toEqual({ id: first.id, name: guest.name, text: "alguém testou o checkout?" });
    room.receive("p-bia", { t: "chat", text: "sem citação", replyTo: "ghost" });
    expect(room.chat.at(-1)?.replyTo).toBeUndefined();
  });

  it("toggles reactions per person and drops empty emojis", () => {
    room.receive("p-caio", { t: "chat", text: "lancei!" });
    const id = room.chat.at(-1)!.id;
    expect(room.receive("p-bia", { t: "chat:react", id, emoji: "🤡" })).toEqual([]);
    room.receive("p-bia", { t: "chat:react", id, emoji: "🎉" });
    room.receive("p-ana", { t: "chat:react", id, emoji: "🎉" });
    expect(room.chat.at(-1)?.reactions).toEqual({ "🎉": [other.id, host.id] });
    room.receive("p-bia", { t: "chat:react", id, emoji: "🎉" });
    room.receive("p-ana", { t: "chat:react", id, emoji: "🎉" });
    expect(room.chat.at(-1)?.reactions).toEqual({});
  });

  it("stamps the sender's badges on the message", () => {
    room.connect("p-top", person("top"), ["top1", "streak"]);
    room.receive("p-top", { t: "chat", text: "oi" });
    expect(room.chat.at(-1)?.badges).toEqual(["top1", "streak"]);
    room.receive("p-caio", { t: "chat", text: "oi" });
    expect(room.chat.at(-1)?.badges).toBeUndefined();
  });
});

describe("fila de apresentação", () => {
  const queue = () => room.state.lineup.map((l) => l.user.id);

  it("a pessoa entra e sai sozinha, sem repetir", () => {
    room.receive("p-caio", { t: "lineup:me", on: true });
    room.receive("p-bia", { t: "lineup:me", on: true });
    expect(room.receive("p-caio", { t: "lineup:me", on: true })).toEqual([]);
    expect(queue()).toEqual([guest.id, other.id]);
    room.receive("p-caio", { t: "lineup:me", on: false });
    expect(queue()).toEqual([other.id]);
  });

  it("não se mistura com a fila de perguntas", () => {
    room.receive("p-caio", { t: "hand", up: true });
    room.receive("p-bia", { t: "lineup:me", on: true });
    expect(queue()).toEqual([other.id]);
    expect(handQueue(room.peers.values(), room.state.handOrder).map((p) => p.id)).toEqual(["p-caio"]);
  });

  it("quem está no palco não entra de novo", () => {
    room.receive("p-ana", { t: "present:start", userId: guest.id, seconds: 300 });
    room.receive("p-caio", { t: "lineup:me", on: true });
    expect(queue()).toEqual([]);
  });
});

describe("signed-up lineup", () => {
  const app = { id: "pr1", name: "forky" } as Project;

  it("seeds the queue in order and keeps people the host added by hand", () => {
    room.receive("p-ana", { t: "lineup:set", userIds: [other.id] });
    room.seed([{ user: guest, project: app }], []);
    expect(room.state.lineup.map((l) => l.user.id)).toEqual([guest.id, other.id]);
  });

  it("drops people who left the signed-up queue", () => {
    room.seed([{ user: guest, project: app }], []);
    room.seed([], [guest.id]);
    expect(room.state.lineup).toEqual([]);
  });

  it("pitches the project the presenter signed up with", () => {
    room.seed([{ user: guest, project: app }], []);
    room.receive("p-ana", { t: "present:next" });
    expect(room.state.presentation?.project?.id).toBe("pr1");
  });

  it("keeps the signed-up project when the host reorders", () => {
    room.seed([{ user: guest, project: app }], []);
    room.receive("p-ana", { t: "lineup:set", userIds: [guest.id] });
    expect(room.state.lineup[0].project?.id).toBe("pr1");
  });
});

describe("moderação de fora da call (painel em outra aba)", () => {
  const mod = person("duda", "moderator");

  it("aceita comando de quem é da moderação sem estar na call", () => {
    room.receive("p-caio", { t: "join", mic: true, cam: false });
    const out = room.command(mod, { t: "mute", peerId: "p-caio" });
    expect(types(out)).toEqual(["mute", "peer:update"]);
    expect(room.peers.get("p-caio")!.mic).toBe(false);
  });

  it("ignora comando de membro comum", () => {
    expect(room.command(guest, { t: "end" })).toEqual([]);
  });

  it("não deixa o painel gravar (precisa de alguém na call)", () => {
    expect(room.command(mod, { t: "record", on: true })).toEqual([]);
    expect(room.state.recording).toBeNull();
  });

  it("banimento registra quem baniu, mesmo de fora", () => {
    room.command(mod, { t: "ban", userId: guest.id });
    expect(bans).toEqual([{ userId: guest.id, byId: mod.id }]);
  });

  it("troca o tema da sala", () => {
    const out = room.command(mod, { t: "title", title: "  pricing ao vivo  " });
    expect(room.state.title).toBe("pricing ao vivo");
    expect(types(out)).toEqual(["chat", "state"]);
  });

  it("silencia todo mundo menos o host", () => {
    room.receive("p-ana", { t: "join", mic: true, cam: false });
    room.receive("p-caio", { t: "join", mic: true, cam: false });
    room.receive("p-bia", { t: "join", mic: true, cam: false });
    room.command(mod, { t: "mute:all" });
    expect(room.peers.get("p-ana")!.mic).toBe(true);
    expect(room.peers.get("p-caio")!.mic).toBe(false);
    expect(room.peers.get("p-bia")!.mic).toBe(false);
  });

  it("abaixa todas as mãos", () => {
    room.receive("p-caio", { t: "hand", up: true });
    room.receive("p-bia", { t: "hand", up: true });
    room.command(mod, { t: "hands:clear" });
    expect(handQueue(room.peers.values())).toEqual([]);
  });

  it("apaga mensagem e tira do destaque", () => {
    const [{ message }] = room.receive("p-caio", { t: "chat", text: "spam" });
    const id = (message as { message: { id: string } }).message.id;
    room.command(mod, { t: "feature", id });
    const out = room.command(mod, { t: "chat:delete", id });
    expect(types(out)).toEqual(["chat:remove", "state"]);
    expect(room.chat.some((m) => m.id === id)).toBe(false);
    expect(room.state.featured).toBeNull();
  });
});

describe("modos do chat", () => {
  it("só quem está na call: quem só assiste não fala, host fala", () => {
    room.command(host, { t: "chat:mode", mode: "call" });
    expect(room.say(other, [], "de fora", undefined, false)).toEqual([]);
    expect(room.receive("p-caio", { t: "chat", text: "na call" })).toHaveLength(1);
    expect(room.say(host, [], "host de fora", undefined, false)).toHaveLength(1);
  });

  it("pausado: ninguém fala, menos o host", () => {
    room.command(host, { t: "chat:mode", mode: "off" });
    expect(room.receive("p-caio", { t: "chat", text: "oi" })).toEqual([]);
    expect(room.receive("p-ana", { t: "chat", text: "pausei" })).toHaveLength(1);
  });

  it("modo lento segura a segunda mensagem até passar o tempo", () => {
    room.command(host, { t: "chat:slow", seconds: 10 });
    expect(room.receive("p-caio", { t: "chat", text: "1" })).toHaveLength(1);
    clock += 5_000;
    expect(room.receive("p-caio", { t: "chat", text: "2" })).toEqual([]);
    clock += 5_000;
    expect(room.receive("p-caio", { t: "chat", text: "3" })).toHaveLength(1);
  });

  it("recusa tempo de modo lento fora da lista", () => {
    expect(room.command(host, { t: "chat:slow", seconds: 7 })).toEqual([]);
    expect(room.state.slow).toBe(0);
  });
});

describe("gravação pedida pela moderação", () => {
  const mod = person("duda", "moderator");

  it("do painel: manda o primeiro host na call gravar", () => {
    const out = room.command(mod, { t: "record:ask", action: "start" });
    expect(out).toEqual([{ to: "p-ana", message: { t: "record:do", action: "start" } }]);
  });

  it("sem host na call, ninguém recebe a ordem", () => {
    room.disconnect("p-ana");
    expect(room.command(mod, { t: "record:ask", action: "start" })).toEqual([]);
  });

  it("pausar e retomar vão pra quem está gravando, e o estado acompanha", () => {
    room.receive("p-ana", { t: "record", on: true });
    expect(room.command(mod, { t: "record:ask", action: "pause" })).toEqual([
      { to: "p-ana", message: { t: "record:do", action: "pause" } },
    ]);
    room.receive("p-ana", { t: "record:pause", paused: true });
    expect(room.state.recording?.paused).toBe(true);
    expect(room.command(mod, { t: "record:ask", action: "pause" })).toEqual([]);
    expect(room.command(mod, { t: "record:ask", action: "resume" })).toHaveLength(1);
  });

  it("só quem grava pode dizer que pausou", () => {
    room.receive("p-ana", { t: "record", on: true });
    expect(room.receive("p-caio", { t: "record:pause", paused: true })).toEqual([]);
    expect(room.state.recording?.paused).toBeFalsy();
  });

  it("não começa outra gravação por cima", () => {
    room.receive("p-ana", { t: "record", on: true });
    expect(room.command(mod, { t: "record:ask", action: "start" })).toEqual([]);
  });

  it("quem gravava saiu sem parar: a moderação ainda consegue tirar a marca e gravar de novo", () => {
    room.connect("p-eva", person("eva", "moderator"));
    room.receive("p-ana", { t: "record", on: true });
    room.disconnect("p-ana");
    expect(room.command(mod, { t: "record:ask", action: "pause" })).toEqual([]);
    expect(types(room.command(mod, { t: "record:ask", action: "stop" }))).toEqual(["chat", "state"]);
    expect(room.state.recording).toBeNull();
    expect(room.command(mod, { t: "record:ask", action: "start" })).toHaveLength(1);
  });

  it("marca de gravação esquecida some quando a sala reabre, e a de agora continua", () => {
    room.receive("p-ana", { t: "record", on: true });
    const saved = JSON.parse(JSON.stringify(room.state));
    const reopen = (after: number) =>
      new RoomCore("terça de saas", [host.id], { projectOf: () => null, id: () => "x", now: () => clock + after }, { state: saved }).state
        .recording;
    expect(reopen(3 * 3_600_000)).not.toBeNull();
    expect(reopen(7 * 3_600_000)).toBeNull();
  });
});

describe("pix na call", () => {
  const donation = {
    id: "don_1",
    roomId: "principal",
    kind: "question" as const,
    name: "Paula",
    message: "como validar a ideia?",
    site: null,
    banner: null,
    amount: 500,
    paidAt: 900,
    done: false,
    user: null,
    minutes: null,
  };

  it("só a moderação liga o QR Code e tira o alerta", () => {
    room.connect("p1", host);
    room.connect("p2", guest);
    expect(room.receive("p2", { t: "pix:widget", on: true })).toEqual([]);
    expect(room.state.pix).toBe(false);
    expect(types(room.receive("p1", { t: "pix:widget", on: true }))).toEqual(["state"]);
    expect(room.state.pix).toBe(true);
    room.donated(donation, true);
    expect(room.receive("p2", { t: "alert:clear" })).toEqual([]);
    expect(room.state.alert).not.toBeNull();
    expect(types(room.command(host, { t: "alert:clear" }))).toEqual(["state"]);
    expect(room.state.alert).toBeNull();
  });

  it("o Pix pago vira alerta com hora de entrada e avisa no chat", () => {
    clock = 5_000;
    const out = room.donated(donation, true);
    expect(types(out)).toEqual(["chat", "state"]);
    expect(room.state.alert).toMatchObject({ id: "don_1", shownAt: 5_000 });
    expect(room.chat.at(-1)?.text).toContain("Paula mandou R$");
    expect(room.chat.at(-1)?.text).toContain("como validar a ideia?");
    expect(room.chat.at(-1)?.donation).toMatchObject({ id: "don_1", amount: 500 });
    // Mandar de novo pra tela (pelo painel) não repete o aviso no chat.
    expect(types(room.donated(donation, false))).toEqual(["state"]);
  });

  it("o sponsor fica o tempo que pagou, quem paga mais toma o slot e a call acabando libera", () => {
    clock = 10_000;
    const sponsor = {
      ...donation,
      id: "don_s1",
      kind: "sponsor" as const,
      message: "Tapa",
      site: "https://tapa.dev",
      amount: 4000,
      minutes: 10,
    };
    room.donated(sponsor, true);
    expect(room.state.sponsor).toMatchObject({ id: "don_s1", until: 10_000 + 600_000 });
    room.donated({ ...sponsor, id: "don_s1" }, false);
    expect(room.state.sponsor?.until).toBe(610_000);
    clock = 20_000;
    room.donated({ ...sponsor, id: "don_s2", minutes: 5 }, true);
    expect(room.state.sponsor).toMatchObject({ id: "don_s2", until: 320_000 });
    room.command(host, { t: "end" });
    expect(room.state.sponsor).toBeNull();
  });

  it("o slot custa por bloco de 5 min e tomar o lugar dobra o valor de quem está", () => {
    expect(sponsorPrice(5, null)).toBe(1500);
    expect(sponsorPrice(15, null)).toBe(4500);
    expect(sponsorPrice(5, { amount: 1500, minutes: 5 })).toBe(3000);
    expect(sponsorPrice(10, { amount: 4500, minutes: 15 })).toBe(6000);
  });

  it("o slot esvazia quando a sala fica vazia", () => {
    room.donated({ ...donation, kind: "sponsor", message: "Tapa", site: "https://tapa.dev" }, true);
    for (const id of ["p-ana", "p-caio", "p-bia"]) room.disconnect(id);
    expect(types(room.emptied())).toEqual(["state"]);
    expect(room.state.sponsor).toBeNull();
  });

  it("só a moderação manda o biip chamar pro Pix, e cada vez é um recado diferente", () => {
    expect(room.command(guest, { t: "nudge" })).toEqual([]);
    expect(types(room.command(host, { t: "nudge" }))).toEqual(["chat"]);
    const first = room.chat.at(-1);
    expect(first).toMatchObject({ kind: "system", nudge: true, from: { id: "biip" } });
    room.command(host, { t: "nudge" });
    expect(room.chat.at(-1)?.text).not.toBe(first?.text);
  });

  it("as chamadas do biip somem do chat quando a sala reinicia", () => {
    room.receive("p-ana", { t: "chat", text: "oi" });
    room.command(host, { t: "nudge" });
    const again = new RoomCore(
      "terça de saas",
      [host.id],
      { projectOf: () => null, id: () => "n", now: () => clock },
      { chat: JSON.parse(JSON.stringify(room.chat)) },
    );
    expect(again.chat.some((m) => m.nudge)).toBe(false);
    expect(again.chat.some((m) => m.text === "oi")).toBe(true);
  });
});

describe("limite de emoji", () => {
  it("cada pessoa manda no máximo 3 reações a cada 5s, mesmo com duas abas", () => {
    room.connect("p1", guest);
    room.connect("p2", guest);
    const react = (peer: string) => types(room.receive(peer, { t: "react", reaction: "highfive" }));
    expect(react("p1")).toEqual(["react"]);
    expect(react("p2")).toEqual(["react"]);
    expect(react("p1")).toEqual(["react"]);
    expect(react("p2")).toEqual([]);
    clock += 5_000;
    expect(react("p1")).toEqual(["react"]);
  });

  it("ignora reação que não existe", () => {
    room.connect("p1", guest);
    expect(room.receive("p1", { t: "react", reaction: "<img>" as never })).toEqual([]);
  });

  it("segura o põe-e-tira de emoji no chat", () => {
    room.connect("p1", guest);
    room.receive("p1", { t: "chat", text: "oi" });
    const id = room.chat.at(-1)!.id;
    const outs = Array.from({ length: 12 }, () => room.receive("p1", { t: "chat:react", id, emoji: "👍" }).length);
    expect(outs.filter(Boolean)).toHaveLength(8);
  });
});

describe("fila de mãos sobrevive a queda e deploy", () => {
  it("quem cai e volta com outra conexão recupera a mão e o lugar na fila", () => {
    room.connect("p1", guest);
    room.connect("p2", other);
    room.receive("p1", { t: "hand", up: true });
    clock += 10;
    room.receive("p2", { t: "hand", up: true });
    expect(room.state.handOrder).toEqual(["p1", "p2"]);
    room.disconnect("p1");
    expect(room.state.handOrder).toEqual(["p2"]);
    clock += 30_000;
    room.connect("p3", guest);
    expect(room.peers.get("p3")!.hand).not.toBeNull();
    expect(room.state.handOrder).toEqual(["p3", "p2"]);
    expect(handQueue(room.peers.values(), room.state.handOrder).map((p) => p.id)).toEqual(["p3", "p2"]);
  });

  it("depois de um deploy (sala reabre do estado salvo, sem ninguém), todo mundo volta na mesma ordem", () => {
    room.connect("p1", guest);
    room.connect("p2", other);
    room.receive("p2", { t: "hand", up: true });
    clock += 10;
    room.receive("p1", { t: "hand", up: true });
    const saved = JSON.parse(JSON.stringify(room.state));
    const again = new RoomCore(
      "terça de saas",
      [host.id],
      { projectOf: () => null, id: () => `n${++seq}`, now: () => clock },
      { state: saved },
    );
    clock += 5_000;
    again.connect("q1", guest);
    again.connect("q2", other);
    expect(handQueue(again.peers.values(), again.state.handOrder).map((p) => p.id)).toEqual(["q2", "q1"]);
  });

  it("quem demora demais pra voltar perde a mão; abaixar ou limpar tira da fila guardada", () => {
    room.connect("p1", guest);
    room.receive("p1", { t: "hand", up: true });
    room.disconnect("p1");
    clock += 3 * 60_000 + 1;
    room.connect("p2", guest);
    expect(room.peers.get("p2")!.hand).toBeNull();
    room.receive("p2", { t: "hand", up: true });
    room.receive("p2", { t: "hand", up: false });
    room.disconnect("p2");
    room.connect("p3", guest);
    expect(room.peers.get("p3")!.hand).toBeNull();
    room.receive("p3", { t: "hand", up: true });
    room.connect("h", host);
    room.receive("h", { t: "hands:clear" });
    expect(room.state.raised).toEqual([]);
  });

  it("a moderação reordena e a ordem vale depois da reconexão", () => {
    room.connect("h", host);
    room.connect("p1", guest);
    room.connect("p2", other);
    room.receive("p1", { t: "hand", up: true });
    room.receive("p2", { t: "hand", up: true });
    room.receive("h", { t: "hands:order", peerIds: ["p2", "p1"] });
    expect(room.state.handOrder).toEqual(["p2", "p1"]);
    room.disconnect("p2");
    room.connect("p9", other);
    expect(room.state.handOrder).toEqual(["p9", "p1"]);
  });
});

describe("deck da moderação", () => {
  it("só a moderação toca pad, e pad desconhecido é ignorado", () => {
    room.connect("h", host);
    room.connect("p", guest);
    expect(room.receive("p", { t: "pad", id: "airhorn", on: true })).toEqual([]);
    expect(room.command(host, { t: "pad", id: "nada" as never, on: true })).toEqual([]);
    expect(room.command(host, { t: "pad", id: "airhorn", on: true })).toEqual([
      { to: "all", message: { t: "pad", id: "airhorn", on: true } },
    ]);
  });

  it("música: troca de faixa recomeça, mexer no volume não", () => {
    clock = 1_000;
    room.command(host, { t: "music", track: "lofi" });
    expect(room.state.music).toEqual({ track: "lofi", playing: true, volume: 0.35, since: 1_000 });
    clock = 5_000;
    room.command(host, { t: "music", volume: 2 });
    expect(room.state.music).toMatchObject({ volume: 1, since: 1_000 });
    room.command(host, { t: "music", track: "groove" });
    expect(room.state.music).toMatchObject({ track: "groove", since: 5_000 });
    expect(room.command(host, { t: "music", track: "https://evil.example/x.mp3" })).toEqual([]);
    expect(room.command(host, { t: "music", track: "upload:/api/uploads/music/abc.mp3" })).not.toEqual([]);
  });

  it("tela por cima e efeito de passagem", () => {
    room.command(host, { t: "scene", id: "brb" });
    expect(room.state.scene?.id).toBe("brb");
    room.command(host, { t: "scene", id: null });
    expect(room.state.scene).toBeNull();
    room.command(host, { t: "fx", id: "confetti" });
    expect(room.state.fx?.id).toBe("confetti");
  });
});

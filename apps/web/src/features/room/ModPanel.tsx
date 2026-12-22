import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowSquareOut,
  ArrowUpRight,
  Check,
  Copy,
  Eye,
  EyeSlash,
  Microphone,
  QrCode,
  ChalkboardSimple,
  ChartBar,
  ChatCircleDots,
  ChatSlash,
  HandPalm,
  Megaphone,
  MicrophoneSlash,
  PencilSimple,
  Pause,
  Play,
  Presentation,
  Prohibit,
  Record,
  PushPin,
  PushPinSlash,
  SignIn,
  SignOut,
  SpeakerHigh,
  SpeakerSlash,
  Stop,
  Timer,
  Trash,
  UsersThree,
  type Icon,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { handQueue, hosts, type ChatMessage, type ClientMessage, type Donation, type Peer, type RoomState } from "@connect/shared";
import { api } from "../../lib/api";
import { ago, clockTime } from "../../lib/format";
import { roomQuery, useMe } from "../../lib/queries";
import { unlockAudio } from "../../lib/audio";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { useNow } from "../../components/Clock";
import { Input, Label } from "../../components/Field";
import { Queues } from "./Queues";
import { notify } from "../../components/Island";
import { PixelDialog } from "../../components/PixelDialog";
import { Badges, colorOf, PersonCardHost, showPerson } from "./PersonCard";
import { DeckPanel, useDeckSound } from "./Deck";
import { DonateQr, donateUrl } from "./Pix";
import { useWatch } from "./store";
import { PIXEL_FONT } from "../start/pixel";

type Send = (m: ClientMessage) => void;

/**
 * A sala vista pela administração, dentro da tela /admin.
 * Conecta como quem assiste; os comandos valem na hora pra todo mundo.
 */
export function ModPanel({ roomId }: { roomId: string }) {
  const { data: room } = useQuery({ ...roomQuery(roomId), refetchInterval: 30_000 });
  const { view, send, say } = useWatch(roomId, true);
  const cols = useColumns();
  // Som do deck (música e pads) neste painel: ligado por padrão pra administração ouvir o que toca.
  // Quem também está na call em outra aba pode deixar mudo aqui pra não ouvir em dobro.
  const [sound, setSound] = useState(true);
  useDeckSound(view.state, view.pads, sound);
  const state = view.state;

  if (!state)
    return (
      <p className="m-auto text-[15px] font-medium">
        {view.status === "lost" ? "A conexão com a sala caiu. Tentando de novo..." : "Abrindo a sala..."}
      </p>
    );

  const peers = [...view.peers.values()].sort((a, b) => a.joinedAt - b.joinedAt);
  return (
    <>
      <PersonCardHost />
      <Metrics roomId={roomId} startedAt={room?.startedAt ?? null} peers={peers} view={view} />
      <div
        ref={cols.box}
        style={{ gridTemplateColumns: `${cols.left}px minmax(0,1fr) ${cols.right}px` }}
        className="relative flex min-h-0 flex-1 flex-col overflow-y-auto lg:grid lg:overflow-hidden max-lg:[&>*]:shrink-0"
      >
        <Splitter at={{ left: cols.left }} onDrag={(dx) => cols.drag("left", dx)} onReset={cols.reset} />
        <Splitter at={{ right: cols.right }} onDrag={(dx) => cols.drag("right", -dx)} onReset={cols.reset} />
        <aside className="grid min-h-0 grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] border-r border-chrome-line max-lg:order-3 max-lg:h-[720px]">
          <Activity chat={view.chat} peers={peers} state={state} />
          <ModChat chat={view.chat} state={state} send={send} onSay={say} />
        </aside>
        <div className="flex min-h-0 flex-col max-lg:order-1 lg:overflow-y-auto">
          <Panel
            title="Deck"
            action={
              <button
                onClick={() => {
                  if (!sound) unlockAudio();
                  setSound(!sound);
                }}
                aria-pressed={sound}
                className="flex items-center gap-1.5 rounded-full px-2 py-1 text-[12px] font-medium text-chrome-mute hover:bg-chrome-fill hover:text-chrome-text"
              >
                {sound ? <SpeakerHigh weight="fill" className="size-4" /> : <SpeakerSlash weight="fill" className="size-4" />}
                {sound ? "ouvindo aqui" : "mudo aqui"}
              </button>
            }
          >
            <DeckPanel roomId={roomId} state={state} pads={view.pads} send={send} />
          </Panel>
        </div>
        <aside className="flex min-h-0 flex-col overflow-y-auto border-l border-chrome-line max-lg:order-2 [&>section]:shrink-0">
          <QuickActions state={state} peers={peers} send={send} />
          <PixPanel roomId={roomId} state={state} send={send} />
          <QueuesPanel peers={peers} state={state} send={send} />
          <People peers={peers} state={state} send={send} />
          <Bans />
        </aside>
      </div>
    </>
  );
}

const COLS = { left: 320, right: 340 };
const MIN_SIDE = 240;
const MIN_MIDDLE = 360;

/** Larguras das colunas laterais do painel da sala, arrastáveis e lembradas neste navegador. */
function useColumns() {
  const box = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState<typeof COLS>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("mod-cols") ?? "null") as typeof COLS | null;
      return saved && saved.left > 0 && saved.right > 0 ? saved : COLS;
    } catch {
      return COLS;
    }
  });
  useEffect(() => localStorage.setItem("mod-cols", JSON.stringify(cols)), [cols]);
  const drag = (side: "left" | "right", dx: number) =>
    setCols((c) => {
      const total = box.current?.clientWidth ?? window.innerWidth;
      const other = side === "left" ? c.right : c.left;
      const next = Math.round(Math.min(Math.max(MIN_SIDE, c[side] + dx), total - other - MIN_MIDDLE));
      return { ...c, [side]: next };
    });
  return { box, ...cols, drag, reset: () => setCols(COLS) };
}

/** A borda entre duas colunas: arrasta pra redimensionar, dois cliques volta ao padrão. */
function Splitter({
  at,
  onDrag,
  onReset,
}: {
  at: { left: number } | { right: number };
  onDrag: (dx: number) => void;
  onReset: () => void;
}) {
  const last = useRef<number | null>(null);
  const pos = "left" in at ? { left: at.left - 3 } : { right: at.right - 3 };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      title="Arraste pra redimensionar (dois cliques volta ao padrão)"
      style={pos}
      onDoubleClick={onReset}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (last.current === null) return;
        onDrag(e.clientX - last.current);
        last.current = e.clientX;
      }}
      onPointerUp={() => (last.current = null)}
      onPointerCancel={() => (last.current = null)}
      className="absolute inset-y-0 z-30 hidden w-1.5 cursor-col-resize touch-none transition-colors select-none hover:bg-signal/50 active:bg-signal lg:block"
    />
  );
}

function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`flex min-h-0 flex-col ${className}`}>
      <header className="flex h-10 shrink-0 items-center justify-between border-b border-chrome-line px-4">
        <b className="text-[19px] leading-none font-bold [font-variant-ligatures:none]" style={{ fontFamily: PIXEL_FONT }}>
          {title}
        </b>
        {action}
      </header>
      {children}
    </section>
  );
}

function Metric({ value, label, tone }: { value: React.ReactNode; label: string; tone?: "good" | "bad" }) {
  return (
    <div className="grid min-w-[86px] gap-0.5 rounded-[8px] bg-chrome-fill px-3 py-1.5 leading-none">
      <b className={`text-[17px] font-semibold tabular ${tone === "good" ? "text-live" : tone === "bad" ? "text-signal-stop" : ""}`}>
        {value}
      </b>
      <span className="text-[11px] text-chrome-mute">{label}</span>
    </div>
  );
}

function Metrics({
  roomId,
  startedAt,
  peers,
  view,
}: {
  roomId: string;
  startedAt: string | null;
  peers: Peer[];
  view: ReturnType<typeof useWatch>["view"];
}) {
  const now = useNow(1000).getTime();
  const session = startedAt && peers.length ? clockTime(Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000))) : "—";
  // `watching` conta toda conexão aberta: quem está na call, quem assiste e este painel.
  const outside = Math.max(0, view.watching - peers.length - 1);
  const messages = view.chat.filter((m) => m.kind !== "system").length;
  const rec = view.state?.recording;
  const recording = !rec ? "off" : rec.paused ? "pausada" : `● ${clockTime(Math.max(0, Math.floor((now - rec.since) / 1000)))}`;
  const connection =
    view.status === "open"
      ? { value: "boa", tone: "good" as const }
      : view.status === "lost"
        ? { value: "caiu", tone: "bad" as const }
        : { value: "…" };
  return (
    <div className="flex h-[60px] shrink-0 items-center gap-4 border-y border-chrome-line px-4">
      <div className="mr-auto flex min-w-0 [scrollbar-width:none] gap-1.5 overflow-x-auto">
        <Metric value={session} label="Sessão" />
        <Metric value={peers.length} label="Na call" />
        <Metric value={outside} label="Assistindo" />
        <Metric value={messages} label="Mensagens" />
        <Metric value={handQueue(peers).length} label="Perguntas" />
        <Metric value={recording} label="Gravação" tone={view.state?.recording && !view.state.recording.paused ? "bad" : undefined} />
        <Metric value={connection.value} label="Conexão" tone={connection.tone} />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <a
          href={`/sala/${encodeURIComponent(roomId)}`}
          target={`call-${roomId}`}
          className="flex h-9 items-center gap-2 rounded-full px-3 text-[13px] font-medium hover:bg-chrome-fill max-sm:hidden"
        >
          <ArrowSquareOut className="size-4" /> Abrir a call
        </a>
      </div>
    </div>
  );
}

interface Event {
  key: string;
  at: number;
  icon: Icon;
  who?: Peer["user"];
  text: string;
}

/** Linha do tempo da sala: quem entrou e saiu, mãos, e o que a moderação/sala fez (vem do chat de sistema). */
function Activity({ chat, peers, state }: { chat: ChatMessage[]; peers: Peer[]; state: RoomState }) {
  useNow(30_000);
  const seen = useRef(new Map<string, Peer>());
  const [left, setLeft] = useState<Event[]>([]);
  useEffect(() => {
    const now = new Map(peers.map((p) => [p.id, p]));
    const gone = [...seen.current.values()].filter((p) => !now.has(p.id));
    if (gone.length)
      setLeft((l) =>
        [...gone.map((p) => ({ key: `out-${p.id}`, at: Date.now(), icon: SignOut, who: p.user, text: "saiu da call" })), ...l].slice(0, 40),
      );
    seen.current = now;
  }, [peers]);

  const events = useMemo<Event[]>(
    () =>
      [
        ...peers.map((p) => ({ key: `in-${p.id}`, at: p.joinedAt, icon: SignIn, who: p.user, text: "entrou na call" })),
        ...left,
        ...state.handLog.map((h, i) => ({
          key: `hand-${i}`,
          at: h.at,
          icon: HandPalm,
          who: h.user,
          text: h.up ? "entrou na fila de perguntas" : "saiu da fila de perguntas",
        })),
        ...chat.filter((m) => m.kind === "system").map((m) => ({ key: m.id, at: m.at, icon: Megaphone, text: m.text })),
      ]
        .sort((a, b) => b.at - a.at)
        .slice(0, 80),
    [peers, left, state.handLog, chat],
  );

  return (
    <Panel title="Atividade da sala" className="border-b border-chrome-line">
      <ol className="min-h-0 flex-1 overflow-y-auto">
        {events.length === 0 && <li className="px-4 py-6 text-[13px] text-chrome-mute">Nada aconteceu ainda.</li>}
        {events.map(({ key, at, icon: Glyph, who, text }) => (
          <li key={key} className="flex items-start gap-3 border-b border-chrome-line/60 px-4 py-2.5">
            <Glyph weight="fill" className="mt-0.5 size-4 shrink-0 text-chrome-mute" />
            <span className="grid min-w-0 flex-1 leading-snug">
              {who && <b className="truncate text-[13.5px] font-semibold">{who.name}</b>}
              <span className="text-[12.5px] text-chrome-mute">{text}</span>
            </span>
            <span className="shrink-0 text-[11.5px] text-chrome-mute">{ago(at)}</span>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

/** O chat visto pela moderação: passar o mouse mostra fixar, apagar e banir. */
function ModChat({ chat, state, send, onSay }: { chat: ChatMessage[]; state: RoomState; send: Send; onSay: (text: string) => void }) {
  const staff = useMe()?.role !== "member";
  const [text, setText] = useState("");
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = list.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat.length]);
  const mode = state.chatMode === "off" ? "pausado" : state.chatMode === "call" ? "só na call" : state.slow ? `lento ${state.slow}s` : null;
  return (
    <Panel
      title="Chat"
      action={mode && <span className="rounded-full bg-signal/15 px-2 py-0.5 text-[11px] font-semibold text-signal">{mode}</span>}
    >
      <ol ref={list} className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-2 text-[13.5px] leading-[1.55]">
        {chat.map((m) =>
          m.kind === "system" ? (
            <li key={m.id} className="px-1 text-[12px] text-chrome-mute">
              {m.text}
            </li>
          ) : (
            <li
              key={m.id}
              className={`group relative rounded-[6px] px-1 break-words hover:bg-chrome-fill ${state.featured?.id === m.id ? "bg-signal/10" : ""}`}
            >
              <span className="mr-1 inline-flex translate-y-[3px] gap-1">
                <Badges user={m.from} badges={m.badges} host={state.hostIds.includes(m.from.id)} />
              </span>
              <button
                onClick={(e) => showPerson(m.from, e.currentTarget, m.badges ?? [])}
                className="font-bold hover:underline"
                style={{ color: colorOf(m.from) }}
              >
                {m.from.name.split(" ")[0]}
              </button>
              <span>: {m.text}</span>
              <span className="absolute -top-3 right-1 hidden gap-0.5 rounded-[6px] bg-chrome p-0.5 shadow-menu group-hover:flex">
                <Act
                  icon={state.featured?.id === m.id ? PushPinSlash : PushPin}
                  label={state.featured?.id === m.id ? "tirar do destaque" : "fixar na call"}
                  onClick={() => send({ t: "feature", id: state.featured?.id === m.id ? null : m.id })}
                />
                <Act icon={Trash} label="apagar mensagem" onClick={() => send({ t: "chat:delete", id: m.id })} />
                {staff && !state.hostIds.includes(m.from.id) && m.from.role === "member" && (
                  <Act
                    icon={Prohibit}
                    label={`banir ${m.from.name.split(" ")[0]}`}
                    danger
                    onClick={() => confirm(`Banir ${m.from.name} de todas as salas?`) && send({ t: "ban", userId: m.from.id })}
                  />
                )}
              </span>
            </li>
          ),
        )}
      </ol>
      <form
        className="shrink-0 p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          onSay(text.trim());
          setText("");
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={800}
          placeholder="Falar no chat como moderação"
          aria-label="mensagem no chat"
          className="h-11 w-full rounded-[8px] bg-chrome-fill px-3 text-[14px] ring-1 ring-chrome-line outline-none placeholder:text-chrome-mute focus:ring-2 focus:ring-signal/60"
        />
      </form>
    </Panel>
  );
}

function Act({ icon: Glyph, label, onClick, danger = false }: { icon: Icon; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid size-7 place-items-center rounded-[5px] hover:bg-chrome-hover ${danger ? "text-signal-stop" : ""}`}
    >
      <Glyph weight="bold" className="size-4" />
    </button>
  );
}

function Tile({
  icon: Glyph,
  label,
  onClick,
  on,
  badge,
  danger = false,
  disabled = false,
}: {
  icon: Icon;
  label: string;
  onClick: () => void;
  on?: boolean;
  badge?: number;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={`relative grid h-[96px] press content-between rounded-[10px] p-3 text-left transition-[filter,opacity] hover:brightness-105 disabled:opacity-40 ${
        danger ? "bg-signal-stop text-white" : on === undefined || on ? "bg-signal text-signal-ink" : "bg-chrome-fill text-chrome-text"
      }`}
    >
      <Glyph weight="bold" className="size-6" />
      <span className="flex items-end justify-between gap-2">
        <b className="text-[13.5px] leading-tight font-semibold">{label}</b>
        {on !== undefined && (
          <span className={`relative h-5 w-9 shrink-0 rounded-full ${on ? "bg-signal-ink/80" : "bg-chrome-hover"}`}>
            <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
          </span>
        )}
        {!!badge && on === undefined && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-signal-ink px-1.5 text-[11px] font-bold text-signal tabular">
            {badge}
          </span>
        )}
      </span>
    </button>
  );
}

type Ask = "title" | "announce" | "poll";

/** Ações que mudam a call na hora, pra todo mundo. */
function QuickActions({ state, peers, send }: { state: RoomState; peers: Peer[]; send: Send }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const loud = peers.filter((p) => p.mic && !hosts(p.user, state)).length;
  // A gravação roda no navegador de alguém da moderação/host que está dentro da call.
  const recorder = peers.some((p) => hosts(p.user, state));
  const hands = handQueue(peers).length;
  const done = (m: ClientMessage, said: string) => {
    send(m);
    notify(said, "ok");
  };
  return (
    <Panel title="Ações rápidas">
      <div className="grid grid-cols-2 gap-2.5 p-3">
        <Tile icon={PencilSimple} label="Editar tema da sala" onClick={() => setAsk("title")} />
        <Tile icon={Megaphone} label="Anúncio pra call" onClick={() => setAsk("announce")} />
        {state.poll?.open ? (
          <Tile icon={ChartBar} label="Encerrar enquete" onClick={() => done({ t: "poll:close" }, "enquete encerrada")} />
        ) : (
          <Tile icon={ChartBar} label="Abrir enquete" onClick={() => setAsk("poll")} />
        )}
        {state.poll && <Tile icon={Trash} label="Tirar enquete da tela" onClick={() => done({ t: "poll:clear" }, "enquete removida")} />}
        <Tile
          icon={ChalkboardSimple}
          label="Quadro de ideias"
          on={!!state.board?.open}
          onClick={() => send(state.board?.open ? { t: "board:close" } : { t: "board:open", title: "quadro de ideias" })}
        />
        <Tile
          icon={MicrophoneSlash}
          label="Silenciar todo mundo"
          badge={loud}
          disabled={!loud}
          onClick={() => done({ t: "mute:all" }, "todo mundo silenciado")}
        />
        <Tile
          icon={HandPalm}
          label="Limpar fila de perguntas"
          badge={hands}
          disabled={!hands}
          onClick={() => done({ t: "hands:clear" }, "fila de perguntas limpa")}
        />
        {state.presentation ? (
          <Tile icon={Presentation} label="Encerrar apresentação" onClick={() => send({ t: "present:end" })} />
        ) : (
          <Tile
            icon={Presentation}
            label="Chamar o próximo"
            badge={state.lineup.length}
            disabled={!state.lineup.length}
            onClick={() => send({ t: "present:next" })}
          />
        )}
        <Tile
          icon={UsersThree}
          label="Chat só na call"
          on={state.chatMode === "call"}
          onClick={() => send({ t: "chat:mode", mode: state.chatMode === "call" ? "open" : "call" })}
        />
        <Tile
          icon={Timer}
          label="Modo lento (10s)"
          on={state.slow > 0}
          onClick={() => send({ t: "chat:slow", seconds: state.slow ? 0 : 10 })}
        />
        <Tile
          icon={ChatSlash}
          label="Pausar o chat"
          on={state.chatMode === "off"}
          onClick={() => send({ t: "chat:mode", mode: state.chatMode === "off" ? "open" : "off" })}
        />
        {state.recording ? (
          <>
            <Tile
              icon={state.recording.paused ? Play : Pause}
              label={state.recording.paused ? "Retomar gravação" : "Pausar gravação"}
              onClick={() => send({ t: "record:ask", action: state.recording?.paused ? "resume" : "pause" })}
            />
            <Tile
              icon={Stop}
              label="Parar e salvar gravação"
              onClick={() => done({ t: "record:ask", action: "stop" }, "gravação parando e salvando")}
            />
          </>
        ) : (
          <Tile
            icon={Record}
            label={recorder ? "Gravar a call" : "Gravar (precisa de host na call)"}
            disabled={!recorder}
            onClick={() => done({ t: "record:ask", action: "start" }, "gravação pedida")}
          />
        )}
      </div>
      {ask && <AskSheet key={ask} ask={ask} state={state} onClose={() => setAsk(null)} send={send} />}
    </Panel>
  );
}

function AskSheet({ ask, state, onClose, send }: { ask: Ask; state: RoomState; onClose: () => void; send: Send }) {
  const [text, setText] = useState(ask === "title" ? state.title : "");
  const [options, setOptions] = useState(["", ""]);
  const head = {
    title: { title: "Editar tema da sala", sub: "Todo mundo vê o tema novo na hora, e ele fica salvo na sala." },
    announce: { title: "Anúncio pra call", sub: "Aparece em destaque pra quem está na call e no chat." },
    poll: { title: "Abrir enquete", sub: "A pergunta aparece em cima do vídeo e todo mundo vota." },
  };
  const opts = options.map((o) => o.trim()).filter(Boolean);
  const ok = !!text.trim() && (ask !== "poll" || opts.length >= 2);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ok) return;
    if (ask === "title") send({ t: "title", title: text });
    if (ask === "announce") send({ t: "announce", text });
    if (ask === "poll") send({ t: "poll:open", question: text, options: opts });
    notify(ask === "title" ? "tema atualizado" : ask === "announce" ? "anúncio enviado" : "enquete aberta", "ok");
    onClose();
  };
  return (
    <PixelDialog title={head[ask].title} width={480} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4 overflow-y-auto px-5 pt-1 pb-7 sm:px-7">
        <p className="text-[15px] leading-snug font-medium">{head[ask].sub}</p>
        <div className="grid gap-2">
          <Label>{ask === "poll" ? "Pergunta" : ask === "title" ? "Tema" : "Mensagem"}</Label>
          <Input autoFocus value={text} maxLength={ask === "title" ? 80 : 280} onChange={(e) => setText(e.target.value)} />
        </div>
        {ask === "poll" && (
          <div className="grid gap-2">
            <Label>Opções</Label>
            {options.map((o, i) => (
              <Input
                key={i}
                value={o}
                maxLength={60}
                placeholder={`Opção ${i + 1}`}
                onChange={(e) => setOptions((all) => all.map((x, j) => (j === i ? e.target.value : x)))}
              />
            ))}
            {options.length < 6 && (
              <Button type="button" size="sm" tone="plain" onClick={() => setOptions((all) => [...all, ""])}>
                + opção
              </Button>
            )}
          </div>
        )}
        <Button tone="primary" size="lg" disabled={!ok}>
          {ask === "title" ? "Salvar tema" : ask === "announce" ? "Enviar anúncio" : "Abrir enquete"}
        </Button>
      </form>
    </PixelDialog>
  );
}

/** Quem está na call, mãos levantadas primeiro, com as ações por pessoa. */
const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Pix na call: o QR na tela e os Pix que caíram (pergunta pra ler, pitch pra chamar). */
function PixPanel({ roomId, state, send }: { roomId: string; state: RoomState; send: Send }) {
  const client = useQueryClient();
  const key = ["donations", roomId];
  const list = useQuery({ queryKey: key, queryFn: () => api.roomDonations(roomId), refetchInterval: 15_000 });
  // Caiu Pix novo (o alerta mudou): atualiza a lista na hora.
  useEffect(() => {
    if (state.alert) client.invalidateQueries({ queryKey: key });
  }, [state.alert?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const show = useMutation({
    mutationFn: (id: string) => api.showDonation(roomId, id),
    onSuccess: () => notify("Pix na tela", "ok"),
    onError: (e) => notify(e.message, "warn"),
  });
  const mark = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) => api.markDonation(roomId, id, done),
    onMutate: ({ id, done }) => client.setQueryData<Donation[]>(key, (old) => old?.map((d) => (d.id === id ? { ...d, done } : d))),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
  const donations = [...(list.data ?? [])].sort((a, b) => Number(a.done) - Number(b.done) || b.paidAt - a.paidAt);
  const total = (list.data ?? []).reduce((sum, d) => sum + d.amount, 0);
  const [copied, setCopied] = useState(false);
  return (
    <Panel
      title="Pix na call"
      className="border-t border-chrome-line"
      action={total > 0 ? <span className="text-[12px] font-semibold text-live tabular">{brl(total)} em 7 dias</span> : undefined}
    >
      <div className="grid gap-3 p-3">
        <div className="flex items-center gap-3 rounded-[10px] bg-chrome-fill p-2.5">
          <DonateQr roomId={roomId} className="size-16 shrink-0" />
          <div className="grid min-w-0 flex-1 gap-1.5">
            <span className="truncate text-[12px] text-chrome-mute">{donateUrl(roomId).replace(/^https?:\/\//, "")}</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => send({ t: "pix:widget", on: !state.pix })}
                aria-pressed={state.pix}
                className={`flex h-8 press items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold ${state.pix ? "bg-signal text-signal-ink" : "bg-chrome-hover"}`}
              >
                <QrCode weight="bold" className="size-4" /> {state.pix ? "QR na tela" : "Mostrar QR na tela"}
              </button>
              <button
                onClick={() => send({ t: "nudge" })}
                className="flex h-8 press items-center gap-1.5 rounded-full bg-chrome-hover px-3 text-[12.5px] font-medium"
              >
                <img src="/biipo/logo-64.png" alt="" className="size-4 rounded-full bg-signal p-px" /> chamar no chat
              </button>
              <button
                onClick={async () => {
                  await navigator.clipboard.writeText(donateUrl(roomId)).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="flex h-8 press items-center gap-1.5 rounded-full bg-chrome-hover px-3 text-[12.5px] font-medium"
              >
                {copied ? <Check weight="bold" className="size-4" /> : <Copy className="size-4" />} link
              </button>
            </div>
          </div>
        </div>
        {state.alert && (
          <button
            onClick={() => send({ t: "alert:clear" })}
            className="flex h-9 press items-center justify-center gap-2 rounded-[10px] bg-chrome-hover text-[12.5px] font-semibold"
          >
            <EyeSlash className="size-4" /> Tirar o alerta da tela
          </button>
        )}
        {list.isError && <p className="text-[12.5px] text-signal-stop">{list.error.message}</p>}
        {list.data && !donations.length && (
          <p className="text-[12.5px] text-chrome-mute">Nenhum Pix ainda. Liga o QR na tela pra galera mandar pergunta ou pitch.</p>
        )}
        <ul className="grid gap-2">
          {donations.map((d) => (
            <li key={d.id} className={`grid gap-2 rounded-[10px] bg-chrome-fill p-3 ${d.done ? "opacity-55" : ""}`}>
              <div className="flex items-start gap-2">
                {d.kind === "pitch" ? (
                  <Microphone weight="fill" className="mt-0.5 size-4 shrink-0 text-signal" />
                ) : (
                  <ChatCircleDots weight="fill" className="mt-0.5 size-4 shrink-0 text-signal" />
                )}
                <span className="grid min-w-0 flex-1 leading-snug">
                  <b className="truncate text-[13.5px] font-semibold">
                    {d.name} · <span className="text-live">{brl(d.amount)}</span>
                  </b>
                  <span className="text-[11.5px] text-chrome-mute">
                    {d.kind === "pitch" ? "quer fazer pitch" : "pergunta"} · {ago(d.paidAt)}
                  </span>
                </span>
              </div>
              {d.message && <p className="text-[13px] leading-snug break-words">{d.message}</p>}
              {d.banner && <img src={d.banner} alt="" className="max-h-24 w-full rounded-[8px] bg-black/30 object-contain" />}
              {d.site && (
                <a
                  href={d.site}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-1 truncate text-[12.5px] font-medium text-signal hover:underline"
                >
                  {d.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} <ArrowUpRight className="size-3.5 shrink-0" />
                </a>
              )}
              <div className="flex gap-1.5">
                {state.alert?.id === d.id ? (
                  <button
                    onClick={() => send({ t: "alert:clear" })}
                    className="flex h-8 press items-center gap-1.5 rounded-full bg-signal px-3 text-[12px] font-semibold text-signal-ink"
                  >
                    <EyeSlash className="size-3.5" /> Tirar da tela
                  </button>
                ) : (
                  <button
                    onClick={() => show.mutate(d.id)}
                    disabled={show.isPending}
                    className="flex h-8 press items-center gap-1.5 rounded-full bg-chrome-hover px-3 text-[12px] font-semibold disabled:opacity-50"
                  >
                    <Eye className="size-3.5" /> Mostrar na tela
                  </button>
                )}
                <button
                  onClick={() => mark.mutate({ id: d.id, done: !d.done })}
                  aria-pressed={d.done}
                  className="flex h-8 press items-center gap-1.5 rounded-full bg-chrome-hover px-3 text-[12px] font-medium"
                >
                  <Check weight="bold" className="size-3.5" />{" "}
                  {d.done ? "Respondida" : d.kind === "pitch" ? "Já fez o pitch" : "Respondida"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

function QueuesPanel({ peers, state, send }: { peers: Peer[]; state: RoomState; send: Send }) {
  return (
    <Panel title="Filas" className="border-t border-chrome-line">
      <div className="p-3">
        <Queues state={state} peers={peers} host send={send} />
      </div>
    </Panel>
  );
}

function People({ peers, state, send }: { peers: Peer[]; state: RoomState; send: Send }) {
  const staff = useMe()?.role !== "member";
  const queue = handQueue(peers, state.handOrder);
  const presenting = state.presentation?.presenter.id;
  // Quem está com o mic aberto vem primeiro (é quem a moderação precisa achar rápido pra silenciar),
  // depois a fila de mãos e o resto por ordem de chegada.
  const open = peers.filter((p) => p.mic);
  const ordered = [...open, ...queue.filter((p) => !p.mic), ...peers.filter((p) => !p.mic && p.hand === null)];
  const unmuted = open.filter((p) => !hosts(p.user, state)).length;
  return (
    <Panel
      title={`Na call (${peers.length})`}
      className="border-t border-chrome-line"
      action={
        open.length > 0 ? (
          <span className="flex items-center gap-1.5 text-[12px] font-semibold text-live">
            <Microphone weight="fill" className="size-3.5" /> {open.length} com mic aberto
            {unmuted > 1 && (
              <button
                onClick={() => send({ t: "mute:all" })}
                className="ml-1 rounded-full bg-signal-stop/15 px-2 py-0.5 text-signal-stop hover:bg-signal-stop/25"
              >
                mutar todos
              </button>
            )}
          </span>
        ) : undefined
      }
    >
      <ul className="grid gap-0.5 p-2">
        {peers.length === 0 && <li className="px-2 py-4 text-[13px] text-chrome-mute">Ninguém na call agora.</li>}
        {ordered.map((p) => {
          const pinned = state.pinned.includes(p.id);
          const host = hosts(p.user, state);
          return (
            <li key={p.id} className="group flex items-center gap-2.5 rounded-[8px] px-2 py-1.5 hover:bg-chrome-fill">
              <button onClick={(e) => showPerson(p.user, e.currentTarget, p.badges ?? [])} aria-label={`perfil de ${p.user.name}`}>
                <Avatar user={p.user} size="sm" />
              </button>
              <span className="grid min-w-0 flex-1 leading-tight">
                <span className="flex items-center gap-1">
                  <Badges user={p.user} badges={p.badges} host={state.hostIds.includes(p.user.id)} size={14} />
                  <b className="truncate text-[13.5px] font-semibold" style={{ color: colorOf(p.user) }}>
                    {p.user.name}
                  </b>
                </span>
                <span className={`text-[11.5px] ${p.mic ? "font-semibold text-live" : "text-chrome-mute"}`}>
                  {[p.mic ? "🎙️ mic aberto" : null, presenting === p.user.id ? "no palco" : null].filter(Boolean).join(" · ") || "mudo"}
                </span>
              </span>
              {!host && p.mic && (
                <button
                  onClick={() => send({ t: "mute", peerId: p.id })}
                  aria-label={`silenciar ${p.user.name}`}
                  title="Silenciar"
                  className="flex h-7 shrink-0 press items-center gap-1 rounded-full bg-signal-stop px-2.5 text-[12px] font-semibold text-white hover:brightness-110"
                >
                  <MicrophoneSlash weight="bold" className="size-3.5" /> mutar
                </button>
              )}
              <span className="flex gap-0.5 opacity-70 group-hover:opacity-100">
                <Act
                  icon={pinned ? PushPinSlash : PushPin}
                  label={pinned ? "desafixar" : "fixar na frente"}
                  onClick={() => send({ t: "pin", peerId: p.id, on: !pinned })}
                />
                {presenting !== p.user.id && (
                  <Act
                    icon={Presentation}
                    label="chamar pro palco"
                    onClick={() => send({ t: "present:start", userId: p.user.id, seconds: 300 })}
                  />
                )}
                {!host && (
                  <>
                    <Act icon={SignOut} label="tirar da call" onClick={() => send({ t: "kick", peerId: p.id })} />
                    {staff && (
                      <Act
                        icon={Prohibit}
                        label="banir"
                        danger
                        onClick={() => confirm(`Banir ${p.user.name} de todas as salas?`) && send({ t: "ban", userId: p.user.id })}
                      />
                    )}
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function Bans() {
  const qc = useQueryClient();
  const bans = useQuery({ queryKey: ["mod", "bans"], queryFn: api.modBans });
  const unban = useMutation({
    mutationFn: (userId: string) => api.unban(userId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["mod", "bans"] });
      notify("banimento removido", "ok");
    },
    onError: (e) => notify(e.message, "warn"),
  });
  return (
    <Panel
      title="Banidos da plataforma"
      className="border-t border-chrome-line"
      action={<ChatCircleDots className="size-4 text-chrome-mute" />}
    >
      {bans.isPending ? (
        <p className="px-4 py-3 text-[13px] text-chrome-mute">carregando…</p>
      ) : !bans.data?.length ? (
        <p className="px-4 py-3 text-[13px] text-chrome-mute">Ninguém banido. Que continue assim.</p>
      ) : (
        <ul className="grid gap-0.5 p-2">
          {bans.data.map((b) => (
            <li key={b.user.id} className="flex items-center gap-2.5 rounded-[8px] px-2 py-1.5 hover:bg-chrome-fill">
              <Avatar user={b.user} size="xs" />
              <span className="grid min-w-0 flex-1 leading-tight">
                <b className="truncate text-[13px] font-medium">{b.user.name}</b>
                <span className="truncate text-[11.5px] text-chrome-mute">
                  por {b.by?.name.split(" ")[0] ?? "—"} · {new Date(b.at).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}
                </span>
              </span>
              <Button size="sm" busy={unban.isPending} onClick={() => unban.mutate(b.user.id)}>
                desbanir
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

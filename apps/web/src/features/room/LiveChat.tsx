import { AnimatePresence, motion } from "motion/react";
import {
  ArrowBendUpLeft,
  ArrowLineRight,
  CaretDown,
  EyeSlash,
  GearSix,
  Heart,
  LockKey,
  PushPin,
  Smiley,
  Timer,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CHAT_EMOJI, hosts as hostsRoom, type ChatMessage, type Peer, type PublicUser, type RoomState } from "@connect/shared";
import { hm } from "../../lib/format";
import { Avatar } from "../../components/Avatar";
import { Badges, colorOf, showPerson } from "./PersonCard";
import { ChatAurora } from "../../components/ChatAurora";
import { BiipNudge, DonationLine, DonationPin, useLiveAlert } from "./Pix";

const EMOJI = [...CHAT_EMOJI, "🔥", "🚀", "👀", "💸", "🫡", "🥑", "✨", "💯", "🤝", "🧠", "🍕", "😎"];

interface Props {
  chat: ChatMessage[];
  state: RoomState | null;
  peers: Peer[];
  watching: number;
  live: boolean;
  me: PublicUser | null;
  onSay: (text: string, replyTo?: string) => void;
  /** Põe/tira um emoji numa mensagem (só dentro da call; sem isso o chat não mostra o botão). */
  onReact?: (id: string, emoji: string) => void;
  /** Visitante tentou falar: abre o modal de entrar (com o que ele já escreveu, se tiver). */
  onGate: (draft?: string) => void;
  /** Assistindo de fora: só comenta quem está na call. Enviar chama isso em vez de mandar pro chat. */
  onOutside?: (draft: string) => void;
  /** Texto pra já começar no campo (o rascunho de quem escreveu antes de entrar). */
  draft?: string;
  onCollapse: () => void;
  /** Dentro da call: abas a mais (pessoas com moderação, palco). Sem isso, o ícone de pessoas mostra a lista simples. */
  panels?: { id: string; label: string; badge?: number; node: React.ReactNode }[];
  className?: string;
  /** Quem está dentro da call (não só assistindo): conta pro modo "só quem está na call". */
  inCall?: boolean;
  onPix?: () => void;
}

function Name({ user, badges }: { user: PublicUser; badges?: ChatMessage["badges"] }) {
  return (
    <button
      type="button"
      onClick={(e) => showPerson(user, e.currentTarget, badges ?? [])}
      className="font-bold hover:underline"
      style={{ color: colorOf(user) }}
    >
      {user.name.split(" ")[0]}
    </button>
  );
}

/** O chat da página inicial: escuro, nomes coloridos, selos, ranking de quem mais fala e mensagem fixada. */
export function LiveChat({
  chat,
  state,
  peers,
  watching,
  live,
  me,
  onSay,
  onReact,
  onGate,
  onOutside,
  draft,
  onCollapse,
  panels,
  className,
  inCall = false,
  onPix,
}: Props) {
  const [text, setText] = useState(draft ?? "");
  const [reply, setReply] = useState<ChatMessage | null>(null);
  // Mensagem com as ações abertas (no toque, já que celular não tem hover) e com o seletor de emoji aberto.
  const [active, setActive] = useState<string | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  // Espelha as regras do servidor (RoomCore.say) pra dizer por que não dá pra falar, em vez de sumir com a mensagem.
  const mod = !!me && !!state && hostsRoom(me, state);
  const mode = state?.chatMode ?? "open";
  // De fora da call, só a moderação fala; o resto digita e, ao enviar, é chamado pra entrar.
  const outside = !inCall && !mod && !!onOutside;
  const blocked = !!me && !mod && (mode === "off" || (mode === "call" && !inCall && !outside));
  const slow = mod ? 0 : (state?.slow ?? 0);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  const [tab, setTab] = useState("chat");
  const panel = panels?.find((p) => p.id === tab);
  const peopleTab = panels ? (panels[0]?.id ?? "people") : "people";
  const [menu, setMenu] = useState<"emoji" | "settings" | null>(null);
  const [times, setTimes] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [pinHidden, setPinHidden] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const hosts = new Set(state?.hostIds ?? []);
  const featured = state?.featured && state.featured.id !== pinHidden ? state.featured : null;

  // Quem mais falou nessa sessão, como o ranking de apoiadores no topo do chat.
  const leaders = useMemo(() => {
    const n = new Map<string, { user: PublicUser; count: number }>();
    for (const m of chat) {
      if (m.kind === "system") continue;
      const row = n.get(m.from.id) ?? { user: m.from, count: 0 };
      row.count++;
      n.set(m.from.id, row);
    }
    return [...n.values()].sort((a, b) => b.count - a.count).slice(0, 3);
  }, [chat]);

  const pinned = useLiveAlert(state?.alert ?? null)?.alert.id;
  const shown = (quiet ? chat.filter((m) => m.kind !== "system" || m.donation) : chat).filter(
    (m) => !m.donation || m.donation.id !== pinned,
  );
  useEffect(() => {
    const el = list.current;
    if (el && tab === "chat") el.scrollTop = el.scrollHeight;
  }, [shown.length, tab]);

  // Responder/reagir só faz sentido pra quem pode falar no chat agora.
  const canAct = !!me && live && !blocked && !outside;

  const send = () => {
    const t = text.trim();
    if (!me) return onGate(t || undefined);
    if (outside && mode !== "off") return t && onOutside(t);
    if (!t || !live || blocked || wait) return;
    onSay(t, reply?.id);
    setText("");
    setReply(null);
    setMenu(null);
    if (slow) setWait(slow);
  };

  return (
    <aside
      aria-label="Chat da call"
      className={`relative isolate flex flex-col overflow-hidden bg-(--live-panel) text-(--live-text) ${className ?? "h-[520px] rounded-[14px] ring-1 ring-(--live-line) lg:h-auto"}`}
    >
      <ChatAurora beat={chat.length} stir={text.length} className="-z-10 h-[280px]" />
      <div className="flex min-h-0 flex-1 flex-col lg:absolute lg:inset-0">
        <header className="relative flex h-14 shrink-0 items-center justify-center border-b border-(--live-line) px-3">
          <button
            onClick={onCollapse}
            aria-label="recolher chat"
            className="absolute left-3 grid size-8 place-items-center rounded-[6px] text-(--live-mute) hover:bg-(--live-hover-strong) hover:text-(--live-text) max-lg:hidden"
          >
            <ArrowLineRight weight="bold" className="size-[18px]" />
          </button>
          <b className="text-[16px] font-bold">{tab === "chat" ? "Chat" : (panel?.label ?? "Na call")}</b>
          <button
            onClick={() => setTab(tab === "chat" ? peopleTab : "chat")}
            aria-label={tab === "chat" ? "ver quem está na call" : "voltar pro chat"}
            aria-pressed={tab !== "chat"}
            className="absolute right-3 grid size-8 place-items-center rounded-[6px] text-(--live-mute) hover:bg-(--live-hover-strong) aria-pressed:bg-(--live-hover-strong)"
          >
            <UsersThree weight="fill" className="size-[19px]" />
            {peers.length > 0 && <i className="absolute top-1 right-1 size-2 rounded-full bg-[#4ee08a] ring-2 ring-(--live-panel)" />}
          </button>
        </header>

        {panels && (
          <nav
            className="flex shrink-0 [scrollbar-width:none] gap-1 overflow-x-auto border-b border-(--live-line) px-2"
            aria-label="painéis"
          >
            {[{ id: "chat", label: "Chat", badge: 0 }, ...panels].map((p) => (
              <button
                key={p.id}
                onClick={() => setTab(p.id)}
                aria-current={tab === p.id ? "page" : undefined}
                className="relative flex h-10 shrink-0 items-center gap-1.5 px-2.5 text-[13px] font-semibold text-(--live-mute) hover:text-(--live-text) aria-[current=page]:text-(--live-text)"
              >
                {p.label}
                {!!p.badge && (
                  <span className="grid h-4 min-w-4 place-items-center rounded-full bg-signal px-1 text-[10px] font-bold text-signal-ink tabular">
                    {p.badge}
                  </span>
                )}
                {tab === p.id && <i className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-signal" />}
              </button>
            ))}
          </nav>
        )}

        {panel ? (
          <div className="min-h-0 flex-1 overflow-y-auto">{panel.node}</div>
        ) : tab === "people" ? (
          <People peers={peers} watching={watching} hosts={hosts} />
        ) : (
          <>
            {leaders.length > 0 && (
              <div className="flex shrink-0 [scrollbar-width:none] items-center gap-4 overflow-x-auto border-b border-(--live-line) px-3 py-2 text-[13px]">
                {leaders.map((l, i) => (
                  <span key={l.user.id} className="flex shrink-0 items-center gap-1.5">
                    <span
                      className="grid size-[18px] place-items-center rounded-[4px] text-[11px] font-bold text-[#151412]"
                      style={{ background: ["#f0c35a", "#c8ccd2", "#d48b5c"][i] }}
                    >
                      {i + 1}
                    </span>
                    <button
                      onClick={(e) => showPerson(l.user, e.currentTarget)}
                      className="font-bold hover:underline"
                      style={{ color: colorOf(l.user) }}
                    >
                      {l.user.name.split(" ")[0]}
                    </button>
                    <span className="text-(--live-faint) tabular">{l.count}</span>
                  </span>
                ))}
              </div>
            )}

            <DonationPin alert={state?.alert ?? null} />

            {featured && (
              <div className="relative z-10 mx-2 mt-2 shrink-0 rounded-[8px] bg-(--live-raised) p-2.5 shadow-[0_8px_24px_rgb(0_0_0/0.35)] ring-1 ring-(--live-line)">
                <div className="flex items-center gap-1.5 text-[12px] text-(--live-mute)">
                  <PushPin weight="fill" className="size-3.5 -rotate-45" />
                  <span>Fixado por</span>
                  <Badges user={featured.from} badges={featured.badges} host={hosts.has(featured.from.id)} size={14} />
                  <span className="font-bold" style={{ color: colorOf(featured.from) }}>
                    {featured.from.name.split(" ")[0]}
                  </span>
                  <span className="ml-auto flex items-center gap-0.5">
                    <button
                      onClick={() => setPinHidden(featured.id)}
                      aria-label="esconder mensagem fixada"
                      className="grid size-6 place-items-center rounded-[4px] hover:bg-(--live-hover-strong)"
                    >
                      <EyeSlash className="size-3.5" />
                    </button>
                    <button
                      onClick={() => setPinOpen(!pinOpen)}
                      aria-label={pinOpen ? "recolher" : "ler tudo"}
                      className="grid size-6 place-items-center rounded-[4px] hover:bg-(--live-hover-strong)"
                    >
                      <CaretDown className={`size-3.5 transition-transform ${pinOpen ? "rotate-180" : ""}`} />
                    </button>
                  </span>
                </div>
                <p className={`mt-1 text-[14px] leading-snug font-semibold break-words ${pinOpen ? "" : "line-clamp-2"}`}>
                  {featured.text}
                </p>
              </div>
            )}

            <ol
              ref={list}
              className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-3 text-[14px] leading-[1.6] [overflow-anchor:none]"
            >
              {shown.length === 0 && (
                <li className="py-10 text-center text-[13px] text-(--live-faint)">Ninguém falou ainda. Manda o primeiro oi!</li>
              )}
              {shown.map((m) =>
                m.donation ? (
                  <li key={m.id}>
                    <DonationLine donation={m.donation} />
                  </li>
                ) : m.nudge ? (
                  <li key={m.id}>
                    <BiipNudge message={m} onPix={onPix} />
                  </li>
                ) : m.kind === "system" ? (
                  <li key={m.id} className="text-[12.5px] text-(--live-faint)">
                    {times && <span className="mr-1.5 text-(--live-faint) tabular">{hm(m.at)}</span>}
                    {m.text}
                  </li>
                ) : (
                  <li
                    key={m.id}
                    onClick={() => canAct && setActive(active === m.id ? null : m.id)}
                    className={`group relative -mx-1.5 rounded-[6px] px-1.5 break-words ${canAct ? "hover:bg-(--live-hover)" : ""} ${active === m.id ? "bg-(--live-hover)" : ""}`}
                  >
                    {canAct && (
                      <span
                        className={`absolute -top-3 right-1 z-10 items-center gap-0.5 rounded-[8px] bg-(--live-raised) p-0.5 shadow-[0_8px_20px_rgb(0_0_0/0.4)] ring-1 ring-(--live-line) ${active === m.id || picking === m.id ? "flex" : "hidden group-hover:flex"}`}
                      >
                        {onReact && (
                          <button
                            type="button"
                            aria-label="reagir"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPicking(picking === m.id ? null : m.id);
                            }}
                            className="grid size-7 place-items-center rounded-[6px] text-(--live-mute) hover:bg-(--live-hover-strong) hover:text-(--live-text)"
                          >
                            <Smiley weight="bold" className="size-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={`responder ${m.from.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setReply(m);
                            setActive(null);
                            input.current?.focus();
                          }}
                          className="grid size-7 place-items-center rounded-[6px] text-(--live-mute) hover:bg-(--live-hover-strong) hover:text-(--live-text)"
                        >
                          <ArrowBendUpLeft weight="bold" className="size-4" />
                        </button>
                        {picking === m.id &&
                          onReact &&
                          CHAT_EMOJI.map((e) => (
                            <button
                              key={e}
                              type="button"
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onReact(m.id, e);
                                setPicking(null);
                                setActive(null);
                              }}
                              className="grid size-7 place-items-center rounded-[6px] text-[16px] hover:bg-(--live-hover-strong)"
                            >
                              {e}
                            </button>
                          ))}
                      </span>
                    )}
                    {m.replyTo && (
                      <span className="block truncate text-[12px] leading-tight text-(--live-faint)">
                        ↪ Respondendo {m.replyTo.name.split(" ")[0]}: {m.replyTo.text}
                      </span>
                    )}
                    {times && <span className="mr-1.5 text-[12px] text-(--live-faint) tabular">{hm(m.at)}</span>}
                    <span className="mr-1 inline-flex translate-y-[3px] items-center gap-1 align-baseline">
                      <Badges user={m.from} badges={m.badges} host={hosts.has(m.from.id)} />
                      <button onClick={(e) => showPerson(m.from, e.currentTarget, m.badges ?? [])} aria-label={`perfil de ${m.from.name}`}>
                        <Avatar user={m.from} size="xs" className="!size-[18px]" />
                      </button>
                    </span>
                    <Name user={m.from} badges={m.badges} />
                    <span className="text-(--live-text)">: {m.text}</span>
                    {m.reactions && Object.keys(m.reactions).length > 0 && (
                      <span className="mt-0.5 flex flex-wrap gap-1">
                        {Object.entries(m.reactions).map(([e, who]) => {
                          const mine = !!me && who.includes(me.id);
                          return (
                            <button
                              key={e}
                              type="button"
                              disabled={!canAct || !onReact}
                              onClick={(ev) => {
                                ev.stopPropagation();
                                onReact?.(m.id, e);
                              }}
                              aria-pressed={mine}
                              className={`flex h-6 items-center gap-1 rounded-full px-2 text-[12px] tabular ring-1 disabled:cursor-default ${mine ? "bg-signal/15 ring-signal/60" : "bg-(--live-hover) ring-(--live-line) hover:bg-(--live-hover-strong)"}`}
                            >
                              {e} <span className="text-(--live-mute)">{who.length}</span>
                            </button>
                          );
                        })}
                      </span>
                    )}
                  </li>
                ),
              )}
            </ol>
          </>
        )}

        <div className="relative shrink-0 px-3 pt-1 pb-3">
          <p className="flex items-center gap-1.5 pb-2 text-[12px] text-(--live-mute)">
            {!me || blocked || outside ? (
              <LockKey weight="fill" className="size-3.5" />
            ) : slow ? (
              <Timer weight="fill" className="size-3.5" />
            ) : (
              <Heart weight="fill" className="size-3.5" />
            )}
            {mode === "off" && !mod
              ? "Chat pausado pela moderação"
              : !me || outside
                ? "Só quem está na call comenta"
                : mode === "off"
                  ? "Chat pausado pela moderação"
                  : mode === "call"
                    ? "Só quem está na call fala agora"
                    : slow
                      ? `Modo lento: uma mensagem a cada ${slow}s`
                      : "Chat aberto pra quem é do club"}
          </p>
          <AnimatePresence>
            {menu && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6, transition: { duration: 0.1 } }}
                className="absolute inset-x-3 bottom-[calc(100%-8px)] z-20 rounded-[10px] bg-(--live-raised) p-2 shadow-[0_16px_40px_rgb(0_0_0/0.5)] ring-1 ring-(--live-line)"
              >
                {menu === "emoji" ? (
                  <div className="grid grid-cols-9 gap-0.5">
                    {EMOJI.map((e) => (
                      <button
                        key={e}
                        onClick={() => {
                          setText((t) => t + e);
                          input.current?.focus();
                        }}
                        className="grid aspect-square place-items-center rounded-[6px] text-[19px] hover:bg-(--live-hover-strong)"
                      >
                        {e}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-0.5 text-[13.5px]">
                    <b className="px-2 pt-1 pb-1.5 text-[12px] font-semibold text-(--live-mute) uppercase">Configurações do chat</b>
                    <Toggle on={times} onClick={() => setTimes(!times)} label="Mostrar horário" />
                    <Toggle on={quiet} onClick={() => setQuiet(!quiet)} label="Esconder avisos da sala" />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="grid gap-2"
          >
            {reply && (
              <div className="flex items-center gap-2 rounded-[8px] bg-(--live-hover) px-3 py-1.5 text-[12.5px]">
                <ArrowBendUpLeft weight="bold" className="size-3.5 shrink-0 text-(--live-mute)" />
                <span className="min-w-0 flex-1 truncate text-(--live-mute)">
                  Respondendo <b className="font-semibold text-(--live-text)">{reply.from.name.split(" ")[0]}</b>: {reply.text}
                </span>
                <button
                  type="button"
                  onClick={() => setReply(null)}
                  aria-label="cancelar resposta"
                  className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-(--live-hover-strong)"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            )}
            <label className="flex h-11 items-center gap-2 rounded-[8px] bg-(--live-input) px-3 ring-1 ring-(--live-line) focus-within:ring-2 focus-within:ring-signal/70">
              {me ? (
                <Avatar user={me} size="xs" className="!size-[18px]" />
              ) : (
                <LockKey className="size-[18px] shrink-0 text-(--live-faint)" />
              )}
              <input
                ref={input}
                aria-label="mensagem no chat"
                placeholder={blocked ? "Chat fechado agora" : wait ? `Espera ${wait}s…` : "Manda uma mensagem"}
                value={text}
                maxLength={800}
                disabled={!!me && (!live || blocked)}
                onChange={(e) => setText(e.target.value)}
                className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-(--live-text) outline-none placeholder:text-(--live-faint) disabled:opacity-60"
              />
              <button
                type="button"
                aria-label="emojis"
                onClick={() => setMenu(menu === "emoji" ? null : "emoji")}
                className="grid size-7 place-items-center rounded-[6px] text-(--live-mute) hover:bg-(--live-hover-strong) hover:text-(--live-text)"
              >
                <Smiley weight="bold" className="size-5" />
              </button>
            </label>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                aria-label="configurações do chat"
                onClick={() => setMenu(menu === "settings" ? null : "settings")}
                className="grid size-9 place-items-center rounded-[8px] text-(--live-mute) hover:bg-(--live-hover-strong)"
              >
                <GearSix weight="fill" className="size-5" />
              </button>
              <button
                disabled={!!me && (!live || blocked || !!wait || !text.trim())}
                className="h-9 press rounded-[8px] bg-signal px-4 text-[14px] font-bold text-signal-ink hover:brightness-105 disabled:opacity-50"
              >
                Chat
              </button>
            </div>
          </form>
        </div>
      </div>
    </aside>
  );
}

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center justify-between rounded-[6px] px-2 py-2 hover:bg-(--live-hover-strong)"
    >
      {label}
      <span className={`relative h-5 w-9 rounded-full transition-colors ${on ? "bg-signal" : "bg-(--live-hover-strong)"}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

function People({ peers, watching, hosts }: { peers: Peer[]; watching: number; hosts: Set<string> }) {
  const outside = Math.max(0, watching - peers.length);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
      <p className="px-2 pb-1.5 text-[12px] font-semibold text-(--live-faint) uppercase">Na call · {peers.length}</p>
      {peers.length === 0 && <p className="px-2 py-4 text-[13px] text-(--live-faint)">Ninguém na call agora.</p>}
      <ul className="grid gap-0.5">
        {peers.map((p) => (
          <li key={p.id}>
            <button
              onClick={(e) => showPerson(p.user, e.currentTarget, p.badges ?? [])}
              className="flex w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-left hover:bg-(--live-hover)"
            >
              <Avatar user={p.user} size="sm" />
              <span className="flex min-w-0 flex-1 items-center gap-1">
                <Badges user={p.user} badges={p.badges} host={hosts.has(p.user.id)} />
                <b className="truncate text-[14px]" style={{ color: colorOf(p.user) }}>
                  {p.user.name}
                </b>
              </span>
              {p.hand !== null && <span title="quer perguntar">✋</span>}
              {!p.mic && <span className="text-[11px] text-(--live-faint)">mudo</span>}
            </button>
          </li>
        ))}
      </ul>
      {outside > 0 && <p className="px-2 pt-3 text-[12.5px] text-(--live-faint)">+ {outside} assistindo de fora</p>}
    </div>
  );
}

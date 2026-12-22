import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { Fire, Hammer, Microphone } from "@phosphor-icons/react";
import { Fragment, useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { subBadge, subMonths, subSays, type Badge, type PersonCard as PersonCardInfo, type PublicUser } from "@connect/shared";
import { DevTag, HostTag, SeoTag, SubBadge } from "../../components/SubBadge";
import { personCardQuery } from "../../lib/queries";
import { Avatar } from "../../components/Avatar";
import { Tickets, ticketsOf } from "./Tickets";

// Nomes coloridos no chat, como numa plataforma de live: cada pessoa sempre com a mesma cor.
// A paleta (--name-0…9) muda com o tema pra continuar legível no claro e no escuro.
export function colorOf(user: Pick<PublicUser, "id">) {
  let h = 0;
  for (const ch of user.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `var(--name-${h % 10})`;
}

const RANK: Partial<Record<Badge, { n: number; bg: string }>> = {
  top1: { n: 1, bg: "#ffcc00" },
  top2: { n: 2, bg: "#c8c8be" },
  top3: { n: 3, bg: "#e6e6dd" },
};

/** Os seloszinhos antes do nome: cargo no club, ranking da semana, sequência de presença, host da sala. */
/** Selo com balão no hover (fixo na tela, pra não ser cortado pela rolagem do chat). */
function Seal({
  label,
  className,
  style,
  children,
}: {
  label: string;
  className: string;
  style: React.CSSProperties;
  children: React.ReactNode;
}) {
  const [at, setAt] = useState<DOMRect | null>(null);
  return (
    <span
      aria-label={label}
      onPointerEnter={(e) => setAt(e.currentTarget.getBoundingClientRect())}
      onPointerLeave={() => setAt(null)}
      className={`inline-grid shrink-0 cursor-default place-items-center rounded-[3px] ${className}`}
      style={style}
    >
      {children}
      {at &&
        createPortal(
          <span
            role="tooltip"
            className="pointer-events-none fixed z-[95] -translate-x-1/2 -translate-y-full rounded-[6px] bg-white px-2 py-1 text-[12.5px] font-semibold whitespace-nowrap text-[#151412] shadow-[0_6px_20px_rgb(0_0_0/0.35)]"
            style={{ left: at.left + at.width / 2, top: at.top - 6 }}
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
}

const SAYS: Record<"top1" | "top2" | "top3" | "streak", string> = {
  top1: "Top 1 do ranking da semana",
  top2: "Top 2 do ranking da semana",
  top3: "Top 3 do ranking da semana",
  streak: "Presença em sequência",
};

export function Badges({
  user,
  badges = [],
  host = false,
  size = 16,
}: {
  user: PublicUser;
  badges?: Badge[];
  host?: boolean;
  size?: number;
}) {
  const box = { width: size, height: size };
  const icon = Math.round(size * 0.72);
  return (
    <>
      {badges.includes("dev") && (
        <Seal label="Dev do biip club" className="rounded-full" style={{ height: size }}>
          <DevTag size={size} />
        </Seal>
      )}
      {user.role === "host" && (
        <Seal label="Host do club" className="rounded-full" style={{ height: size }}>
          <HostTag size={size} />
        </Seal>
      )}
      {badges.includes("seo") && (
        <Seal label="SEO Student: esteve na aula do Luis Hoshina" className="rounded-full" style={{ height: size }}>
          <SeoTag size={size} />
        </Seal>
      )}
      {user.role === "moderator" && (
        <Seal label="Moderação" className="bg-[#4ee08a] text-[#0b2614]" style={box}>
          <Hammer weight="fill" size={icon} />
        </Seal>
      )}
      {host && user.role !== "host" && (
        <Seal label="Host da sala" className="bg-[#7c9dff] text-[#0d1633]" style={box}>
          <Microphone weight="fill" size={icon} />
        </Seal>
      )}
      {badges.map((b) => {
        if (b === "verified" || b === "dev" || b === "seo") return null;
        const months = subMonths(b);
        if (months)
          return (
            <Seal key={b} label={subSays(months)} className="" style={box}>
              <SubBadge months={months} size={size} />
            </Seal>
          );
        const rank = RANK[b];
        return rank ? (
          <Seal
            key={b}
            label={SAYS[b as keyof typeof SAYS]}
            className="font-bold text-[#151412] tabular"
            style={{ ...box, background: rank.bg, fontSize: size * 0.68 }}
          >
            {rank.n}
          </Seal>
        ) : (
          <Seal key={b} label={SAYS[b as keyof typeof SAYS]} className="bg-[#ff9a3c] text-[#2a1306]" style={box}>
            <Fire weight="fill" size={icon} />
          </Seal>
        );
      })}
    </>
  );
}

interface Shown {
  user: PublicUser;
  badges: Badge[];
  at: DOMRect;
}

let shown: Shown | null = null;
const listeners = new Set<() => void>();
const set = (v: Shown | null) => {
  shown = v;
  listeners.forEach((l) => l());
};

/** Abre o cartão da pessoa ao lado de onde a foto/nome foi clicado. */
export const showPerson = (user: PublicUser, el: Element, badges: Badge[] = []) => set({ user, badges, at: el.getBoundingClientRect() });

const WIDTH = 340;
const since = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" });

export function PersonCardHost() {
  const open = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => shown,
  );

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && set(null);
    const away = () => set(null);
    document.addEventListener("keydown", close);
    window.addEventListener("resize", away);
    return () => {
      document.removeEventListener("keydown", close);
      window.removeEventListener("resize", away);
    };
  }, [open]);

  // Do lado esquerdo do chat (como na referência); no celular, centralizado.
  const place = (at: DOMRect) => {
    const phone = window.innerWidth < 640;
    const left = phone ? (window.innerWidth - WIDTH) / 2 : Math.max(12, at.left - WIDTH - 14);
    const top = Math.min(Math.max(12, at.top - 120), window.innerHeight - 440);
    return { left, top: Math.max(12, top) };
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <div className="fixed inset-0 z-[70]" onClick={() => set(null)} />
          <motion.div
            key={open.user.id}
            role="dialog"
            aria-label={`perfil de ${open.user.name}`}
            initial={{ opacity: 0, scale: 0.94, x: 10 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.12 } }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            className="fixed z-[71]"
            style={{ width: WIDTH, ...place(open.at) }}
          >
            <Card user={open.user} badges={open.badges} onClose={() => set(null)} />
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function Card({ user, badges: given, onClose }: { user: PublicUser; badges: Badge[]; onClose: () => void }) {
  const info = useQuery(personCardQuery(user.handle)).data;
  const badges: Badge[] = info
    ? [
        ...given.filter((b) => !subMonths(b) && b !== "verified" && b !== "dev"),
        ...(info.subMonths ? [subBadge(info.subMonths)] : []),
        ...(info.dev ? (["dev"] as const) : []),
      ]
    : given;
  return <PersonCardView user={user} badges={badges} info={info} onClose={onClose} />;
}

export function PersonCardView({
  user,
  badges,
  info,
  onClose,
}: {
  user: PublicUser;
  badges: Badge[];
  info: PersonCardInfo | undefined;
  onClose: () => void;
}) {
  const stats = [
    ["no club", info ? since.format(new Date(info.joinedAt)).replace(" de ", " ").replace(".", "") : "…"],
    ["projetos", info ? String(info.projects) : "…"],
    ["sequência", info ? (info.streak ? `${info.streak} sem.` : "—") : "…"],
  ];
  return (
    <div className="grid gap-3 border border-line-strong bg-canvas pb-3 text-[12px] text-text">
      <header className="flex items-center justify-between bg-accent px-3 py-1 text-[13px] text-black">
        <b>@{user.handle}</b>
        <button type="button" onClick={onClose} className="hover:underline pointer-coarse:py-2">
          fechar
        </button>
      </header>
      <div className="flex items-start gap-3 px-3">
        <Avatar user={user} size="lg" />
        <div className="grid min-w-0 gap-1">
          <b className="text-[13px] wrap-anywhere">{user.name}</b>
          <span className="flex flex-wrap items-center gap-1.5">
            <Badges user={user} badges={badges} size={16} />
          </span>
          {user.bio && <p className="line-clamp-3">{user.bio}</p>}
        </div>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 px-3">
        {stats.map(([k, v]) => (
          <Fragment key={k}>
            <dt className="text-mute">{k}:</dt>
            <dd className="tabular">{v}</dd>
          </Fragment>
        ))}
        {user.github && (
          <>
            <dt className="text-mute">github:</dt>
            <dd>
              <a href={`https://github.com/${user.github}`} target="_blank" rel="noopener noreferrer" className="underline">
                {user.github}
              </a>
            </dd>
          </>
        )}
      </dl>
      {info && ticketsOf(info.stickers ?? []).length > 0 && (
        <div className="grid gap-1 px-3">
          <span className="text-mute">presenças:</span>
          <Tickets stickers={info.stickers} width={88} className="gap-1.5" />
        </div>
      )}
    </div>
  );
}

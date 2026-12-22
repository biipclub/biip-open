import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Fire, GithubLogo, Hammer, Microphone, ShieldStar, X } from "@phosphor-icons/react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { subBadge, subMonths, subSays, type Badge, type PersonCard as PersonCardInfo, type PublicUser } from "@connect/shared";
import { DevTag, HostTag, SeoTag, SubBadge } from "../../components/SubBadge";
import { personCardQuery } from "../../lib/queries";
import { Avatar } from "../../components/Avatar";
import { Href } from "../../components/Href";
import { pose } from "../../components/clay";
import { useNotch } from "../../components/notch";
import { Tickets, ticketsOf } from "./Tickets";

// Nomes coloridos no chat, como numa plataforma de live: cada pessoa sempre com a mesma cor.
// A paleta (--name-0…9) muda com o tema pra continuar legível no claro e no escuro.
export function colorOf(user: Pick<PublicUser, "id">) {
  let h = 0;
  for (const ch of user.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `var(--name-${h % 10})`;
}

const RANK: Partial<Record<Badge, { n: number; bg: string }>> = {
  top1: { n: 1, bg: "#f0c35a" },
  top2: { n: 2, bg: "#c8ccd2" },
  top3: { n: 3, bg: "#d48b5c" },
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
            className="pointer-events-none fixed z-[95] -translate-x-1/2 -translate-y-full rounded-[6px] bg-[#f4f1ea] px-2 py-1 text-[12.5px] font-semibold whitespace-nowrap text-[#151412] shadow-[0_6px_20px_rgb(0_0_0/0.35)]"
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
            data-theme="dark"
            className="arena-chrome fixed z-[71]"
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
  const color = colorOf(user);
  const top = badges.find((b) => RANK[b]);
  const { box, top: tab, end, d } = useNotch(0, 0);
  const stats = [
    ["no club", info ? since.format(new Date(info.joinedAt)).replace(" de ", " ").replace(".", "") : "…"],
    ["projetos", info ? String(info.projects) : "…"],
    ["sequência", info ? (info.streak ? `${info.streak} sem.` : "—") : "…"],
  ];
  return (
    <div ref={box} className="relative isolate text-text">
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible">
        <path d={d} className="fill-card" />
      </svg>
      <div className="relative overflow-hidden" style={{ clipPath: d ? `path('${d}')` : undefined }}>
        <div className="relative h-[128px]">
          <span
            aria-hidden="true"
            className="absolute inset-0 opacity-60"
            style={{
              background: "radial-gradient(75% 95% at 76% 20%, color-mix(in oklab, var(--color-accent) 55%, transparent), transparent 74%)",
            }}
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 [mask-image:radial-gradient(ellipse_60%_80%_at_75%_35%,#000_10%,transparent_70%)] opacity-80"
            style={{ backgroundImage: "radial-gradient(var(--dot) 0.6px, transparent 0.95px)", backgroundSize: "5px 5px" }}
          />
          <img
            src={pose(user.pose === "waving" ? "celebrating" : "waving")}
            alt=""
            draggable={false}
            className="absolute right-6 -bottom-4 h-[124px] w-auto [mask-image:linear-gradient(to_top,transparent_8%,#000_58%)]"
          />
          <button
            onClick={onClose}
            aria-label="fechar"
            className="absolute top-3 right-3 grid size-8 press place-items-center rounded-full bg-fill text-mute ring-[1.5px] ring-line-strong hover:text-text"
          >
            <X weight="bold" className="size-3.5" />
          </button>
        </div>

        <div className="relative -mt-11 grid gap-4 px-5 pb-[66px]">
          <span className="w-fit rounded-full bg-card p-1" style={{ boxShadow: `inset 0 0 0 2px ${color}` }}>
            <Avatar user={user} size="lg" />
          </span>
          <div className="grid gap-1.5">
            <b className="display text-[22px] leading-tight font-semibold [overflow-wrap:anywhere]">{user.name}</b>
            <span className="flex flex-wrap items-center gap-1.5">
              <Badges user={user} badges={badges} size={18} />
            </span>
            {user.bio && <p className="line-clamp-2 text-[13px] leading-snug text-mute">{user.bio}</p>}
          </div>
          <dl className="grid grid-cols-3 gap-2">
            {stats.map(([k, v]) => (
              <div key={k} className="grid gap-0.5 rounded-[16px] bg-well px-3 py-2.5 ring-[1.5px] ring-line">
                <dt className="text-[11.5px] text-mute">{k}</dt>
                <dd className="text-[14px] font-semibold tabular">{v}</dd>
              </div>
            ))}
          </dl>
          {info && ticketsOf(info.stickers ?? []).length > 0 && (
            <div className="grid gap-2">
              <span className="text-[11.5px] text-mute">presenças</span>
              <Tickets stickers={info.stickers} width={88} className="gap-1.5" />
            </div>
          )}
        </div>
      </div>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <path d={d} fill="none" className="stroke-line-strong" strokeWidth={1.5} />
      </svg>

      <span ref={tab} className="absolute top-0 left-0 flex h-9 items-center gap-1.5 pr-1 pl-1 text-[12.5px] font-semibold text-mute">
        {top ? (
          <>
            <Badges user={{ ...user, role: "member" }} badges={[top]} size={14} /> top {RANK[top]!.n} da semana
          </>
        ) : user.role !== "member" ? (
          <>
            <ShieldStar weight="fill" className="size-3.5 text-accent-ink dark:text-accent" />
            {user.role === "host" ? "host" : user.role === "admin" ? "admin" : "moderação"}
          </>
        ) : (
          <>@{user.handle}</>
        )}
      </span>
      <span ref={end} className="absolute right-0 bottom-0 flex h-11 items-center gap-2 pl-1">
        {user.github && (
          <a
            href={`https://github.com/${user.github}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            title={`github.com/${user.github}`}
            className="grid size-11 press place-items-center rounded-full bg-fill hover:bg-well"
          >
            <GithubLogo weight="bold" className="size-[18px]" />
          </a>
        )}
        <Href
          href={`/gente/${user.handle}`}
          onClick={onClose}
          className="group flex h-11 press items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-semibold text-on-accent hover:brightness-105"
        >
          ver perfil
          <ArrowRight weight="bold" className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Href>
      </span>
    </div>
  );
}

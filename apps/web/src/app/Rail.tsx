import { useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { motion } from "motion/react";
import { GithubLogo, SignIn, SignOut, WhatsappLogo, type Icon as Glyph } from "@phosphor-icons/react";
import { useState, type MouseEvent, type ReactNode } from "react";
import type { RoomSummary } from "@connect/shared";
import { askLogin } from "../lib/gate";
import { roomsQuery, useMe } from "../lib/queries";
import { Avatar } from "../components/Avatar";
import { Href } from "../components/Href";
import { spring } from "../components/motion";
import { GITHUB, PLACES } from "./nav";

export type Modals = "group" | "profile";

function Tip({ show, label }: { show: boolean; label: string }) {
  return (
    <motion.span
      initial={false}
      animate={show ? { opacity: 1, x: 0, scale: 1 } : { opacity: 0, x: -6, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 520, damping: 34 }}
      className="pointer-events-none absolute top-1/2 left-[calc(100%+14px)] z-50 -translate-y-1/2 rounded-[10px] bg-card px-2.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-text shadow-menu"
    >
      {label}
    </motion.span>
  );
}

/** Uma linha do menu: leva pra uma página, abre um site de fora ou faz uma ação, conforme o que recebe. */
function RailButton({
  href,
  onClick,
  icon: Icon,
  label,
  name = label,
  active = false,
  expanded,
  bulge,
  children,
}: {
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  icon?: Glyph;
  label: string;
  /** O nome lido em voz alta, quando o texto na tela não basta. */
  name?: string;
  active?: boolean;
  expanded: boolean;
  /** O item ativo vira a aba que sai do conteúdo (desenhada pelo Bulge); sem ela, ganha só um fundo. */
  bulge?: boolean;
  /** No lugar do ícone. */
  children?: ReactNode;
}) {
  const [hover, setHover] = useState(false);
  const className = `relative flex h-11 press items-center rounded-[14px] transition-colors ${expanded ? "w-full gap-3 px-3" : "w-11 justify-center"} ${active ? (bulge ? "text-text" : "bg-chrome-fill text-chrome-text") : "text-chrome-mute hover:bg-chrome-hover hover:text-chrome-text"}`;
  const inside = (
    <>
      {Icon && <Icon className={`relative size-[22px] shrink-0 ${active ? "text-accent-ink" : ""}`} weight={active ? "fill" : "duotone"} />}
      {children}
      {expanded && <span className="relative truncate text-[13px] font-medium">{label}</span>}
    </>
  );
  return (
    <div className={expanded ? "relative w-full" : "relative"} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      {href?.startsWith("http") ? (
        <a href={href} target="_blank" rel="noreferrer" aria-label={name} className={className}>
          {inside}
        </a>
      ) : href ? (
        <Href href={href} onClick={onClick} aria-label={name} aria-current={active ? "page" : undefined} data-place className={className}>
          {inside}
        </Href>
      ) : (
        <button type="button" onClick={onClick} aria-label={name} className={className}>
          {inside}
        </button>
      )}
      <Tip show={!expanded && hover} label={label} />
    </div>
  );
}

/** Quem está ao vivo agora, como a lista de canais de uma plataforma de live. Clicar entra na sala. */
function LiveList({ expanded }: { expanded: boolean }) {
  const rooms = (useQuery(roomsQuery).data ?? []).filter((r) => r.live);
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!rooms.length) return null;
  return (
    <div className={`grid gap-1 ${expanded ? "w-full" : "justify-items-center"}`}>
      {expanded && (
        <span className="px-3 pt-1 pb-1 text-[11.5px] font-semibold tracking-wide text-chrome-mute uppercase">Ao vivo agora</span>
      )}
      {rooms.slice(0, 8).map((r) => (
        <LiveRow key={r.id} room={r} expanded={expanded} active={path === `/sala/${r.id}`} />
      ))}
    </div>
  );
}

function LiveRow({ room, expanded, active }: { room: RoomSummary; expanded: boolean; active: boolean }) {
  const [hover, setHover] = useState(false);
  const lead = room.people[0];
  return (
    <div className={expanded ? "relative w-full" : "relative"} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}>
      <Href
        href={`/sala/${room.id}`}
        aria-label={`${room.title}, ${room.count} na call`}
        aria-current={active ? "true" : undefined}
        className={`flex press items-center rounded-[14px] transition-colors ${expanded ? "h-12 w-full gap-2.5 px-2.5" : "size-11 justify-center"} ${active ? "bg-chrome-hover text-chrome-text" : "text-chrome-text hover:bg-chrome-hover"}`}
      >
        <span className="relative shrink-0">
          {lead ? (
            <Avatar user={lead} size="sm" />
          ) : (
            <img src="/biipo/logo-64.png" alt="" className="size-[30px] rounded-full bg-chrome-fill p-1" />
          )}
          <i className="live-dot absolute -right-0.5 -bottom-0.5 size-2.5 ring-2 ring-chrome" />
        </span>
        {expanded && (
          <>
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate text-[13px] font-semibold">{room.title}</span>
              <span className="truncate text-[11.5px] text-chrome-mute">{lead ? lead.name : "sala aberta"}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-[12px] font-medium text-chrome-text tabular">
              <i className="live-dot size-1.5" />
              {room.count}
            </span>
          </>
        )}
      </Href>
      <Tip show={!expanded && hover} label={`${room.title} · ${room.count}`} />
    </div>
  );
}

// O primeiro item começa abaixo do canto arredondado da área de conteúdo (28px) mais a curva de cima
// da aba (16px); senão as duas curvas se cruzam.
export function Rail({
  onLogout,
  onOpen,
  expanded,
  bulge = false,
}: {
  /** Sem ela (na call), não mostra o Sair. */
  onLogout?: () => void;
  onOpen: (modal: Modals) => void;
  expanded: boolean;
  bulge?: boolean;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const me = useMe();
  return (
    <nav
      id="desktop-navigation"
      aria-label="principal"
      className={`relative z-30 flex h-full min-h-0 flex-col items-center gap-2 px-4 pb-4 ${bulge ? "pt-[60px]" : "pt-4"}`}
    >
      {PLACES.filter((p) => !p.admin || me?.role === "admin").map((p) => (
        <RailButton
          key={p.href}
          expanded={expanded}
          bulge={bulge}
          href={p.href}
          icon={p.icon}
          label={p.label}
          active={p.match(path)}
          onClick={(e) => {
            if (me ? bulge || !p.admin : p.open) return;
            e.preventDefault();
            // Na call a administração abre em outra aba, pra não encolher o vídeo.
            if (me) window.open(p.href, "admin");
            else askLogin(p.href);
          }}
        />
      ))}
      {me && <RailButton expanded={expanded} icon={WhatsappLogo} label="Grupo" onClick={() => onOpen("group")} />}
      <RailButton expanded={expanded} href={GITHUB} icon={GithubLogo} label="GitHub" name="código aberto no GitHub" />
      <i className="my-2 h-px w-6 shrink-0 bg-chrome-line" />
      {/* Aberto: rola na vertical sem vazar pro lado. Recolhido: sem corte, pros tooltips aparecerem. */}
      <div className={`min-h-0 ${expanded ? "w-full [scrollbar-width:thin] overflow-x-hidden overflow-y-auto" : ""}`}>
        <LiveList expanded={expanded} />
      </div>
      <div className={`mt-auto grid justify-items-center gap-2 pt-4 ${expanded ? "w-full" : ""}`}>
        {me?.onboarded ? (
          <>
            <RailButton expanded={expanded} label={me.name} name={`editar perfil de ${me.name}`} onClick={() => onOpen("profile")}>
              <Avatar user={me} size="sm" />
            </RailButton>
            {onLogout && <RailButton expanded={expanded} icon={SignOut} label="Sair" onClick={onLogout} />}
          </>
        ) : (
          <RailButton expanded={expanded} icon={SignIn} label="Entrar" onClick={() => askLogin()} />
        )}
      </div>
    </nav>
  );
}

export function TabBar({ onOpen }: { onOpen: (modal: Modals) => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const me = useMe();
  const item = "grid justify-items-center gap-1 py-1 text-[10.5px] font-medium press";
  return (
    <nav aria-label="principal" className="grid auto-cols-fr grid-flow-col px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))]">
      {PLACES.filter((p) => !p.admin || me?.role === "admin").map((p) => {
        const active = p.match(path);
        const Icon = p.icon;
        return (
          <Href
            key={p.href}
            href={p.href}
            aria-current={active ? "page" : undefined}
            className={`${item} ${active ? "text-chrome-text" : "text-chrome-mute"}`}
          >
            <span className="relative grid h-8 w-14 place-items-center">
              {active && <motion.span layoutId="tab-active" transition={spring} className="absolute inset-0 rounded-full bg-signal" />}
              <Icon className={`relative size-[22px] ${active ? "text-signal-ink" : ""}`} weight={active ? "fill" : "duotone"} />
            </span>
            {p.label}
          </Href>
        );
      })}
      {me && (
        <button type="button" onClick={() => onOpen("group")} className={`${item} text-chrome-mute`}>
          <span className="grid h-8 w-14 place-items-center">
            <WhatsappLogo className="size-[22px]" weight="duotone" />
          </span>
          Grupo
        </button>
      )}
    </nav>
  );
}

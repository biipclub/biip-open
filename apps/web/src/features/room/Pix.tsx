import { useEffect, useId, useMemo, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, ChatCircleText, Microphone, Plus, QrCode, SealCheck, X } from "@phosphor-icons/react";
import { renderSVG } from "uqr";
import { ALERT_MS, DONATION_MIN, type ChatMessage, type Donation, type RoomState } from "@connect/shared";
import { useMe } from "../../lib/queries";
import { cue } from "../../lib/sound";
import { Avatar } from "../../components/Avatar";
import { Sheet } from "../../components/Sheet";
import { BlurText } from "../../components/BlurText";
import { DonateFlow, SponsorFlow } from "./Donate";

const money = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 });

export const donateUrl = (roomId: string) =>
  `${location.origin}/donate${roomId === "principal" ? "" : `?sala=${encodeURIComponent(roomId)}`}`;

const hostOf = (site: string) => domain(site) || site;

const KIND = { question: "pergunta", pitch: "pedido de pitch", sponsor: "sponsor da call" } as const;

const about = (d: Donation) =>
  d.kind === "sponsor"
    ? `patrocina a call com ${d.message}${d.site ? ` · ${hostOf(d.site)}` : ""}`
    : `quer fazer um pitch${d.site ? ` · ${hostOf(d.site)}` : ""}`;
const POP = { type: "spring", stiffness: 420, damping: 16 } as const;

/** QR Code que leva pro /donate desta sala. */
export function DonateQr({ roomId, className = "" }: { roomId: string; className?: string }) {
  const src = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(donateUrl(roomId), { border: 1, ecc: "M" }))}`,
    [roomId],
  );
  return <img src={src} alt="QR Code pra mandar um Pix pra call" className={`rounded-[10px] bg-white p-1.5 ${className}`} />;
}

const ticket = (w: number, h: number, stub: number, r = 16, bite = 7) =>
  [
    `M ${r} 0 H ${stub - bite} A ${bite} ${bite} 0 0 0 ${stub + bite} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r}`,
    `V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${stub + bite} A ${bite} ${bite} 0 0 0 ${stub - bite} ${h}`,
    `H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`,
  ].join(" ");

function Peek({ roomId, open, side }: { roomId: string; open: boolean; side: "top" | "bottom" }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.span
          initial={{ opacity: 0, scale: 0.6, y: side === "top" ? 10 : -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: side === "top" ? 6 : -6 }}
          transition={{ type: "spring", stiffness: 460, damping: 26 }}
          style={{ transformOrigin: side === "top" ? "0% 100%" : "0% 0%" }}
          className={`pointer-events-none absolute left-0 z-40 grid w-[176px] justify-items-center gap-2 rounded-[22px] bg-card p-3 text-center ring-[1.5px] ring-line-strong max-sm:hidden ${side === "top" ? "bottom-[calc(100%+10px)]" : "top-[calc(100%+10px)]"}`}
        >
          <DonateQr roomId={roomId} className="size-[150px]" />
          <span className="text-[11.5px] leading-tight text-mute">aponta a câmera do celular ou clica pra mandar daqui</span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** O QR na tela da call, ligado pela moderação. */
export function PixTicket({ roomId, onOpen, className = "" }: { roomId: string; onOpen: () => void; className?: string }) {
  const [peek, setPeek] = useState(false);
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      onHoverStart={() => setPeek(true)}
      onHoverEnd={() => setPeek(false)}
      aria-label="Mandar um Pix pra call"
      data-theme="dark"
      initial={{ opacity: 0, y: 14, rotate: -3 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      exit={{ opacity: 0, y: 10, rotate: 2 }}
      whileHover={{ y: -3, rotate: -1.5 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 380, damping: 20 }}
      style={{ width: TICKET_W, height: TICKET_H }}
      className={`group relative bg-transparent text-left text-text ${className}`}
    >
      <svg aria-hidden="true" viewBox={`0 0 ${TICKET_W} ${TICKET_H}`} className="absolute inset-0 size-full overflow-visible">
        <path
          d={ticket(TICKET_W, TICKET_H, STUB)}
          className="fill-card stroke-line-strong transition-[stroke] group-hover:stroke-accent"
          strokeWidth={1.5}
        />
        <line
          x1={STUB}
          x2={STUB}
          y1={11}
          y2={TICKET_H - 11}
          className="stroke-line-strong"
          strokeWidth={2}
          strokeLinecap="round"
          strokeDasharray="0.1 6"
        />
      </svg>
      <span className="absolute top-1/2 left-[9px] -translate-y-1/2">
        <DonateQr roomId={roomId} className="size-[46px] !rounded-[8px] !p-1" />
      </span>
      <span className="absolute inset-y-0 right-12 left-[76px] grid content-center gap-0.5 leading-tight">
        <span className="flex items-center gap-1.5 text-[9.5px] font-bold tracking-[0.16em] text-accent uppercase">
          <i className="live-dot size-1.5 bg-accent" /> pix na call
        </span>
        <b className="truncate text-[13.5px] font-semibold">Pergunta ou pitch</b>
        <span className="truncate text-[11px] text-mute">a partir de {money(DONATION_MIN.question)}</span>
      </span>
      <span className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-accent text-on-accent transition-transform group-hover:rotate-[-20deg]">
        <ArrowRight weight="bold" className="size-4" />
      </span>
      <Peek roomId={roomId} open={peek} side="top" />
    </motion.button>
  );
}

export function PixChip({ roomId, onOpen, className = "" }: { roomId: string; onOpen: () => void; className?: string }) {
  const [peek, setPeek] = useState(false);
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      onHoverStart={() => setPeek(true)}
      onHoverEnd={() => setPeek(false)}
      aria-label="Mandar um Pix pra call"
      data-theme="dark"
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.7 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 480, damping: 22 }}
      className={`pointer-events-auto relative flex items-center gap-1.5 rounded-full bg-card py-[3px] pr-2.5 pl-[3px] text-[11.5px] font-bold tracking-wide text-text uppercase ring-[1.5px] ring-line-strong hover:ring-accent ${className}`}
    >
      <span className="grid size-[20px] place-items-center rounded-full bg-accent text-on-accent">
        <QrCode weight="bold" className="size-3" />
      </span>
      pix
      <Peek roomId={roomId} open={peek} side="bottom" />
    </motion.button>
  );
}

export function DonateSheet({ roomId, open, onClose }: { roomId: string; open: boolean; onClose: () => void }) {
  const me = useMe();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Manda um Pix pra call"
      subtitle="Sua pergunta ou pitch aparece na tela e fica fixada no chat por 1 minuto."
      width={520}
    >
      <DonateFlow room={roomId} prefill={me ? { name: me.name, email: me.email ?? "" } : undefined} bare />
    </Sheet>
  );
}

/**
 * Alerta do Pix que acabou de cair. Conta o tempo a partir de quando chegou neste navegador
 * (relógio de cada um pode estar torto), e ignora alerta velho de quem entrou depois.
 */
export function useLiveAlert(alert: RoomState["alert"]) {
  const key = alert ? `${alert.id}:${alert.shownAt}` : null;
  const [until, setUntil] = useState<{ key: string; at: number } | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!alert || !key) return;
    if (Date.now() - alert.shownAt > ALERT_MS + 60_000) return;
    setUntil({ key, at: Date.now() + ALERT_MS });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = !!alert && until?.key === key && until.at > Date.now();
  useEffect(() => {
    if (!live || !until) return;
    const timer = window.setTimeout(() => tick((n) => n + 1), until.at - Date.now() + 50);
    return () => window.clearTimeout(timer);
  }, [live, until]);
  return live && until ? { alert: alert!, endsAt: until.at } : null;
}

const TICKET_W = 248;
const TICKET_H = 60;
const STUB = 64;

function Count({ to, delay }: { to: number; delay: number }) {
  const still = useReducedMotion();
  const value = useMotionValue(still ? to : 0);
  const [text, setText] = useState(money(still ? to : 0));
  useMotionValueEvent(value, "change", (v) => setText(money(Math.round(v / 100) * 100)));
  useEffect(() => {
    if (still) return;
    const run = animate(value, to, { duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] });
    return () => run.stop();
  }, [to, delay, still, value]);
  return <span className="tabular">{text}</span>;
}

function Words({ text, delay }: { text: string; delay: number }) {
  const still = useReducedMotion();
  if (still) return <>{text}</>;
  return (
    <>
      {text.split(" ").map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 8, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.4, delay: delay + i * 0.045, ease: [0.22, 1, 0.36, 1] }}
          className="inline-block"
        >
          {word}&nbsp;
        </motion.span>
      ))}
    </>
  );
}

const DRIPS = [
  { x: "14%", r: 9, y: 10, at: 0.35 },
  { x: "31%", r: 6, y: 5, at: 0.5 },
  { x: "58%", r: 11, y: 14, at: 0.42 },
  { x: "77%", r: 7, y: 6, at: 0.58 },
  { x: "90%", r: 5, y: 3, at: 0.66 },
];

function Seconds({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return <span className="tabular">{Math.max(0, Math.ceil((endsAt - now) / 1000))}s</span>;
}

function HoneyPin({ donation, endsAt }: { donation: Donation; endsAt: number }) {
  const still = useReducedMotion();
  const goo = `goo-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const left = Math.max(0, endsAt - Date.now()) / 1000;
  const Icon = donation.kind === "pitch" ? Microphone : ChatCircleText;
  return (
    <div role="status" className="relative overflow-hidden rounded-[20px] bg-(--live-raised) text-(--live-text) ring-[1.5px] ring-signal">
      <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[96px] w-full overflow-visible">
        <defs>
          <filter id={goo}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
          </filter>
        </defs>
        <g filter={`url(#${goo})`} className="fill-signal">
          <rect width="100%" height="64" />
          {DRIPS.map((d) => (
            <motion.circle
              key={d.x}
              cx={d.x}
              r={d.r}
              initial={still ? false : { cy: 56 }}
              animate={{ cy: 64 + d.y }}
              transition={{ type: "spring", stiffness: 120, damping: 7, delay: d.at }}
            />
          ))}
        </g>
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-30"
        style={{ backgroundImage: "radial-gradient(var(--color-signal-ink) 0.8px, transparent 1.2px)", backgroundSize: "6px 6px" }}
      />

      <div className="relative flex h-16 items-center gap-2.5 px-3 text-signal-ink">
        <motion.span
          initial={still ? false : { scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ ...POP, delay: 0.1 }}
          className="grid size-9 shrink-0 place-items-center rounded-full bg-signal-ink text-signal"
        >
          <Icon weight="fill" className="size-4" />
        </motion.span>
        <span className="grid min-w-0 leading-none">
          <span className="text-[10px] font-black tracking-[0.18em] uppercase">biip donate</span>
          <span className="mt-1 text-[12px] font-semibold opacity-75">{KIND[donation.kind]}</span>
        </span>
        <motion.b
          initial={still ? false : { scale: 0.4, y: 12 }}
          animate={{ scale: 1, y: 0 }}
          transition={{ ...POP, delay: 0.2 }}
          className="ml-auto text-[30px] leading-none font-black tracking-[-0.03em]"
        >
          <Count to={donation.amount} delay={0.25} />
        </motion.b>
      </div>

      <div className="relative grid gap-2 px-3.5 pt-6 pb-3">
        <span className="flex min-w-0 items-center gap-2">
          {donation.user && <Avatar user={donation.user} size="sm" className="ring-2 ring-signal" />}
          <b className="truncate text-[15px] leading-tight font-bold">
            <BlurText text={donation.name} delay={0.45} step={0.03} />
          </b>
          <span className="shrink-0 rounded-full bg-signal/15 px-2 py-0.5 text-[9.5px] font-black tracking-[0.14em] text-signal uppercase ring-1 ring-signal/60">
            sponsor
          </span>
        </span>
        {donation.kind === "question" && donation.message ? (
          <p className="text-[15px] leading-snug font-semibold break-words">
            <Words text={`“${donation.message}”`} delay={0.6} />
          </p>
        ) : (
          <span className="text-[13.5px] text-(--live-mute)">{about(donation)}</span>
        )}
        <span className="mt-1 flex items-center gap-2 text-[11px] font-semibold text-(--live-mute)">
          <span className="relative h-2 flex-1 overflow-hidden rounded-full bg-(--live-hover-strong)">
            <motion.i
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: left, ease: "linear" }}
              className="absolute inset-0 origin-left rounded-full bg-signal"
            />
          </span>
          fixado · <Seconds endsAt={endsAt} />
        </span>
      </div>
    </div>
  );
}

function IslandDonate({ donation, endsAt, onClear }: { donation: Donation; endsAt: number; onClear?: () => void }) {
  const still = useReducedMotion();
  const Icon = donation.kind === "pitch" ? Microphone : ChatCircleText;
  const left = Math.max(0, endsAt - Date.now()) / 1000;
  return (
    <div role="status" className="relative grid w-[min(380px,84vw)] gap-3 p-4">
      <div className="flex items-center gap-2 text-[11.5px] font-medium text-signal">
        <Icon weight="fill" className="size-3.5" /> biip donate · {KIND[donation.kind]}
        {onClear && (
          <button
            onClick={onClear}
            aria-label="tirar o Pix da tela"
            className="ml-auto grid size-6 press place-items-center rounded-full bg-white/10 text-chrome-text hover:bg-white/16"
          >
            <X weight="bold" className="size-3" />
          </button>
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <span className="flex min-w-0 items-center gap-2">
            {donation.user && <Avatar user={donation.user} size="xs" />}
            <b className="truncate text-[16px] font-semibold">
              <BlurText text={donation.name} delay={0.2} step={0.03} />
            </b>
          </span>
          <span className="text-[10px] font-bold tracking-[0.14em] text-chrome-mute uppercase">sponsor da call</span>
        </div>
        <motion.span
          initial={still ? false : { scale: 0.3 }}
          animate={{ scale: 1 }}
          transition={{ ...POP, delay: 0.25 }}
          className="flex h-9 shrink-0 items-center rounded-full bg-signal px-4 text-[14px] font-bold text-signal-ink"
        >
          <Count to={donation.amount} delay={0.3} />
        </motion.span>
      </div>
      {donation.kind === "question" && donation.message ? (
        <p className="line-clamp-3 text-[13.5px] leading-snug break-words text-chrome-text/85">
          <Words text={`“${donation.message}”`} delay={0.4} />
        </p>
      ) : (
        <span className="text-[13px] text-chrome-mute">{about(donation)}</span>
      )}
      <motion.i
        aria-hidden="true"
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: left, ease: "linear" }}
        className="absolute inset-x-4 bottom-0 h-[2px] origin-left rounded-full bg-signal"
      />
    </div>
  );
}

export function IslandPix({ alert, onClear }: { alert: RoomState["alert"]; onClear?: () => void }) {
  const live = useLiveAlert(alert);
  const key = live ? `${live.alert.id}:${live.alert.shownAt}` : null;
  useEffect(() => {
    if (key) cue("cash", 0.05);
  }, [key]);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-center">
      <AnimatePresence>
        {live && (
          <motion.div
            key={key}
            initial={{ y: -40, opacity: 0, scale: 0.94 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -30, opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="pointer-events-auto bg-chrome text-chrome-text pixel-frame"
          >
            <IslandDonate donation={live.alert} endsAt={live.endsAt} onClear={onClear} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DonationPin({ alert }: { alert: RoomState["alert"] }) {
  const live = useLiveAlert(alert);
  return (
    <AnimatePresence initial={false}>
      {live && (
        <motion.div
          key={`${live.alert.id}:${live.alert.shownAt}`}
          initial={{ opacity: 0, y: -14, scaleY: 0.6 }}
          animate={{ opacity: 1, y: 0, scaleY: 1 }}
          exit={{ opacity: 0, y: -8, scaleY: 0.7, transition: { duration: 0.2 } }}
          transition={{ type: "spring", stiffness: 380, damping: 26 }}
          style={{ transformOrigin: "50% 0%" }}
          className="relative z-10 mx-2 mt-3 shrink-0"
        >
          <HoneyPin donation={live.alert} endsAt={live.endsAt} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function DonationLine({ donation }: { donation: Donation }) {
  return (
    <div className="-mx-1.5 my-0.5 grid gap-0.5 rounded-[8px] border-l-[3px] border-signal bg-signal/8 py-1.5 pr-2 pl-2.5 leading-snug">
      <span className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
        <span className="shrink-0 text-[10px] font-bold tracking-[0.14em] text-signal uppercase">biip donate</span>
        <b className="truncate font-semibold">{donation.name}</b>
        <span className="shrink-0 rounded-full bg-signal px-1.5 text-[11.5px] font-bold text-signal-ink tabular">
          {money(donation.amount)}
        </span>
      </span>
      {donation.kind === "question" && donation.message ? (
        <span className="text-[13.5px] break-words text-(--live-text)">“{donation.message}”</span>
      ) : (
        <span className="text-[12.5px] text-(--live-mute)">{about(donation)}</span>
      )}
    </div>
  );
}

const domain = (site: string) => {
  try {
    return new URL(/^https?:\/\//i.test(site) ? site : `https://${site}`).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

function SiteIcon({ name, site, size }: { name: string; site: string; size: number }) {
  const [host, setHost] = useState(() => domain(site));
  useEffect(() => {
    const t = window.setTimeout(() => setHost(domain(site)), 350);
    return () => window.clearTimeout(t);
  }, [site]);
  const sources = host.includes(".")
    ? [
        `https://icon.horse/icon/${host}`,
        `https://icons.duckduckgo.com/ip3/${host}.ico`,
        `https://www.google.com/s2/favicons?domain=${host}&sz=128`,
      ]
    : [];
  const [miss, setMiss] = useState({ host, n: 0 });
  const src = sources[miss.host === host ? miss.n : 0];
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden bg-white font-bold text-[#151412] ring-[1.5px] ring-line-strong"
      style={{ width: size, height: size, borderRadius: size * 0.3, fontSize: size * 0.42 }}
    >
      {src ? (
        <img
          key={src}
          src={src}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          style={{ width: size * 0.64, height: size * 0.64, objectFit: "contain" }}
          onError={() => setMiss((m) => ({ host, n: (m.host === host ? m.n : 0) + 1 }))}
        />
      ) : (
        (name.trim()[0] ?? "?").toUpperCase()
      )}
    </span>
  );
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function useSponsor(sponsor: RoomState["sponsor"]) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!sponsor) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [sponsor]);
  return sponsor && sponsor.until > now ? { sponsor, left: sponsor.until - now } : null;
}

function SponsorCard({ name, site, tag, big }: { name: string; site: string; tag: React.ReactNode; big?: boolean }) {
  const still = useReducedMotion();
  return (
    <>
      <motion.span
        key={site}
        initial={still ? false : { scale: 0.4, rotate: -25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={POP}
        className="shrink-0"
      >
        <SiteIcon name={name} site={site} size={big ? 56 : 42} />
      </motion.span>
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="flex items-center gap-1.5 text-[9.5px] font-black tracking-[0.18em] text-accent uppercase">{tag}</span>
        <b className={`truncate font-bold ${big ? "mt-0.5 text-[18px]" : "text-[14px]"}`}>
          <BlurText text={name || "Seu projeto"} delay={0.1} step={0.03} />
        </b>
        <span className={`truncate text-mute ${big ? "text-[12.5px]" : "text-[11px]"}`}>{site ? hostOf(site) : "seuprojeto.com"}</span>
      </span>
      <span
        className={`grid shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-transform group-hover:rotate-[-35deg] ${big ? "size-10" : "size-8"}`}
      >
        <ArrowUpRight weight="bold" className="size-4" />
      </span>
    </>
  );
}

export function SponsorSlot({
  sponsor,
  onOpen,
  className = "",
}: {
  sponsor: RoomState["sponsor"];
  onOpen: () => void;
  className?: string;
}) {
  const live = useSponsor(sponsor);
  const box = "group relative flex h-[60px] w-full items-center gap-2.5 rounded-[18px] bg-card p-2 text-left text-text";
  const spring = { type: "spring", stiffness: 380, damping: 22 } as const;
  return (
    <div
      data-theme="dark"
      className={`relative w-[272px] max-w-full min-w-[180px] origin-bottom-right bg-transparent @max-[959px]:w-[230px] @max-[959px]:min-w-0 @max-[959px]:scale-[0.62] ${className}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {live ? (
          <motion.div
            key={live.sponsor.id}
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={spring}
            className="relative"
          >
            <motion.a
              href={live.sponsor.site ?? undefined}
              target="_blank"
              rel="noopener sponsored"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              transition={spring}
              className={`${box} overflow-hidden ring-[1.5px] ring-accent`}
            >
              <SponsorCard
                name={live.sponsor.message}
                site={live.sponsor.site ?? ""}
                tag={
                  <>
                    sponsor <span className="text-mute tabular">· {clock(live.left)}</span>
                  </>
                }
              />
              <motion.i
                aria-hidden="true"
                key={live.sponsor.until}
                initial={{ scaleX: live.left / ((live.sponsor.minutes ?? 5) * 60_000) }}
                animate={{ scaleX: 0 }}
                transition={{ duration: live.left / 1000, ease: "linear" }}
                className="absolute inset-x-0 bottom-0 h-[3px] origin-left bg-accent"
              />
            </motion.a>
          </motion.div>
        ) : (
          <motion.button
            key="free"
            type="button"
            onClick={onOpen}
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.97 }}
            transition={spring}
            className={`${box} border-[1.5px] border-dashed border-line-strong hover:border-accent`}
          >
            <span className="grid size-[42px] shrink-0 place-items-center rounded-[13px] border-[1.5px] border-dashed border-line-strong text-mute transition-colors group-hover:border-accent group-hover:text-accent">
              <Plus weight="bold" className="size-5 transition-transform group-hover:rotate-90" />
            </span>
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="flex items-center gap-1.5 text-[9.5px] font-black tracking-[0.18em] text-accent uppercase">
                <i className="live-dot size-1.5 bg-accent" /> slot de sponsor
              </span>
              <b className="truncate text-[14px] font-bold">Seu projeto aqui</b>
              <span className="truncate text-[11px] text-mute">{money(DONATION_MIN.sponsor)} a cada 5 min</span>
            </span>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-on-accent transition-transform group-hover:translate-x-0.5">
              <ArrowRight weight="bold" className="size-4" />
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export function SponsorSheet({
  roomId,
  sponsor,
  open,
  onClose,
}: {
  roomId: string;
  sponsor: RoomState["sponsor"];
  open: boolean;
  onClose: () => void;
}) {
  const me = useMe();
  const live = useSponsor(sponsor);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={live ? `Tomar o slot de ${live.sponsor.message}` : "Patrocine esta call"}
      subtitle="Seu projeto fica na tela da call, com favicon e link pro site, pelo tempo que você escolher."
      width={540}
    >
      <SponsorFlow
        room={roomId}
        current={live ? live.sponsor : null}
        prefill={me ? { name: me.name, email: me.email ?? "" } : undefined}
        preview={({ name, site, minutes }) => (
          <div data-theme="dark" className="grid gap-2 rounded-[26px] bg-[#0d0c0b] p-3 ring-[1.5px] ring-line-strong">
            <span className="px-1 text-[10px] font-bold tracking-[0.16em] text-mute uppercase">assim fica na tela</span>
            <div className="group flex items-center gap-3 rounded-[22px] bg-card p-2.5 text-text ring-[1.5px] ring-accent">
              <SponsorCard
                name={name}
                site={site}
                big
                tag={
                  <>
                    sponsor <span className="text-mute tabular">· {minutes}:00</span>
                  </>
                }
              />
            </div>
          </div>
        )}
      />
    </Sheet>
  );
}

export function BiipNudge({ message, onPix }: { message: ChatMessage; onPix?: () => void }) {
  const still = useReducedMotion();
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 24 }}
      className="-mx-1.5 my-1 rounded-[16px] bg-(--live-raised) p-2.5 ring-[1.5px] ring-(--live-line)"
    >
      <span className="flex items-center gap-1.5 text-[13.5px]">
        <motion.span
          initial={still ? false : { scale: 0.3, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ ...POP, delay: 0.1 }}
          className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full bg-signal"
        >
          <img src="/biipo/logo-64.png" alt="" draggable={false} className="size-5 object-contain" />
        </motion.span>
        <b className="font-bold text-signal">biip</b>
        <SealCheck weight="fill" className="size-4 text-[#7c9dff]" aria-label="perfil oficial" />
        <span className="rounded-full px-1.5 text-[9px] font-black tracking-[0.14em] text-(--live-mute) uppercase ring-1 ring-(--live-line)">
          oficial
        </span>
      </span>
      <p className="mt-1 text-[13.5px] leading-snug text-(--live-text)">{message.text}</p>
      {onPix && (
        <button
          type="button"
          onClick={onPix}
          className="mt-2 flex h-8 press items-center gap-1.5 rounded-full bg-signal pr-3 pl-1 text-[12.5px] font-bold text-signal-ink"
        >
          <span className="grid size-6 place-items-center rounded-full bg-signal-ink text-signal">
            <QrCode weight="bold" className="size-3.5" />
          </span>
          mandar um Pix
        </button>
      )}
    </motion.div>
  );
}

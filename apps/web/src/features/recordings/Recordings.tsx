import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowUpRight, Clock as Clock3, Play, Sparkle as Sparkles } from "@phosphor-icons/react";
import { useState } from "react";
import type { Clay, PublicUser, Recording } from "@connect/shared";
import { Shell } from "../../app/Shell";
import { ago, clockTime, day, plural } from "../../lib/format";
import { recordingsQuery } from "../../lib/queries";
import { Avatar, AvatarStack } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { CLAY, CLAYS, pose } from "../../components/clay";
import { Empty } from "../../components/Empty";
import { useNotch } from "../../components/notch";
import { Href } from "../../components/Href";
import { Chip, PageHead, Section } from "../../components/Page";
import { KIND } from "../home/kinds";

/** Cor estável da capa: apresentador > primeiro participante > hash do id. */
function tintOf(recording: Recording): string {
  const lead = leadOf(recording);
  if (lead) return CLAY[lead.clay];
  let h = 0;
  for (const ch of recording.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CLAY[CLAYS[h % CLAYS.length] as Clay];
}

const leadOf = (r: Recording): PublicUser | undefined => r.chapters.find((c) => c.presenter)?.presenter ?? r.people[0];

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((c) => mix(c).toString(16).padStart(2, "0")).join("")}`;
};

const SCRUB = 2.6;
const HOP = { type: "spring", stiffness: 420, damping: 14 } as const;
function Chapters({
  recording,
  hover,
  tint,
  track = "bg-black/15",
}: {
  recording: Recording;
  hover: boolean;
  tint: string;
  track?: string;
}) {
  const marks = recording.chapters.length ? recording.chapters.map((c) => c.at).sort((a, b) => a - b) : [0];
  const total = Math.max(1, recording.duration);
  const parts = marks.map((at, i) => ({ start: at / total, size: ((marks[i + 1] ?? total) - at) / total }));
  return (
    <span className="flex h-1.5 w-full gap-1">
      {parts.map((p, i) => (
        <span key={i} className={`relative h-full overflow-hidden rounded-full ${track}`} style={{ flexGrow: Math.max(p.size, 0.04) }}>
          <motion.i
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ background: tint }}
            initial={false}
            animate={{ width: hover ? "100%" : "0%" }}
            transition={hover ? { duration: p.size * SCRUB, delay: p.start * SCRUB, ease: "linear" } : { duration: 0.25 }}
          />
        </span>
      ))}
    </span>
  );
}

function Dots({ tint, big }: { tint: string; big: boolean }) {
  const step = big ? 9 : 7;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_75%_90%_at_78%_22%,#000,transparent_72%)]"
      style={{
        backgroundImage: `radial-gradient(${shade(tint, -0.32)} 0.9px, transparent 1.3px)`,
        backgroundSize: `${step}px ${step}px`,
        opacity: 0.55,
      }}
    />
  );
}

function Thumb({ recording, big, hover }: { recording: Recording; big: boolean; hover: boolean }) {
  const lead = leadOf(recording);
  const rest = recording.people.filter((p) => p.id !== lead?.id);
  const tint = tintOf(recording);
  const deep = shade(tint, -0.62);
  const { box, top, end, d } = useNotch();

  return (
    <div ref={box} className="relative aspect-video">
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: d ? `path('${d}')` : undefined, background: tint, color: deep }}>
        <Dots tint={tint} big={big} />

        {lead && (
          <motion.img
            src={pose(lead.pose)}
            alt=""
            loading="lazy"
            draggable={false}
            initial={false}
            animate={hover ? { y: "-4%", rotate: -4 } : { y: 0, rotate: 0 }}
            transition={HOP}
            style={{ transformOrigin: "50% 100%" }}
            className={`pointer-events-none absolute bottom-[-6%] w-auto [mask-image:linear-gradient(to_top,transparent_4%,#000_34%)] ${big ? "right-[7%] h-[90%]" : "right-[5%] h-[86%]"}`}
          />
        )}

        <div
          className={`pointer-events-none absolute inset-y-0 left-0 grid content-between ${big ? "w-[58%] gap-4 px-6 pt-16 pb-6 sm:px-8 sm:pt-20 sm:pb-8" : "w-[56%] gap-2 px-3.5 pt-10 pb-3.5"}`}
        >
          <b
            className={`display leading-[1.02] font-bold tracking-tight text-balance ${big ? "text-[28px] sm:text-[46px]" : "line-clamp-2 text-[17px]"}`}
          >
            {recording.title}
          </b>
          <span className={`grid ${big ? "gap-4" : "gap-2.5"}`}>
            {lead && (
              <span className="flex min-w-0 items-center gap-2">
                <Avatar user={lead} size={big ? "sm" : "xs"} className="ring-2" />
                {rest.length > 0 && <AvatarStack people={rest} max={big ? 4 : 2} size="xs" ring="ring-transparent" />}
                {big && <span className="truncate text-[13px] font-semibold opacity-70">{lead.name}</span>}
              </span>
            )}
            <Chapters recording={recording} hover={hover} tint={deep} />
          </span>
        </div>

        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <motion.span
            initial={false}
            animate={hover ? { scale: 1, opacity: 1 } : { scale: 0.5, opacity: 0 }}
            transition={{ type: "spring", stiffness: 480, damping: 22 }}
            className={`grid place-items-center rounded-full bg-[#1f1a16] text-[#fffdf7] ${big ? "size-16" : "size-12"}`}
          >
            <Play weight="fill" className={`translate-x-0.5 ${big ? "size-7" : "size-5"}`} />
          </motion.span>
        </span>
      </div>

      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <motion.path
          d={d}
          fill="none"
          stroke={tint}
          strokeWidth={2.5}
          strokeLinecap="round"
          initial={false}
          animate={{ pathLength: hover ? 1 : 0, opacity: hover ? 1 : 0 }}
          transition={{ pathLength: { duration: 0.7, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.2 } }}
        />
      </svg>

      <span
        ref={top}
        className={`absolute top-0 left-0 flex items-center gap-1.5 font-bold tracking-[0.1em] text-mute uppercase ${big ? "h-8 text-[11.5px]" : "h-6 text-[10px]"}`}
      >
        <i className="size-2 rounded-full" style={{ background: tint }} />
        {KIND[recording.kind]}
      </span>

      <span ref={end} className={`absolute right-0 bottom-0 flex items-center gap-1.5 ${big ? "h-8" : "h-6"}`}>
        {recording.recapReady && (
          <span title="tem resumo" className={`grid place-items-center rounded-full bg-fill text-text ${big ? "size-7" : "size-6"}`}>
            <Sparkles weight="fill" className="size-3.5" />
          </span>
        )}
        <span className={`font-semibold text-text tabular ${big ? "text-[14px]" : "text-[12.5px]"}`}>{clockTime(recording.duration)}</span>
      </span>
    </div>
  );
}

function Vod({ recording, i, big }: { recording: Recording; i: number; big: boolean }) {
  const lead = leadOf(recording);
  const [hover, setHover] = useState(false);
  return (
    <motion.div
      onHoverStart={() => setHover(true)}
      onHoverEnd={() => setHover(false)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04, type: "spring", stiffness: 280, damping: 28 }}
      className={big ? "sm:col-span-2 sm:row-span-2" : ""}
    >
      <Href href={`/gravacoes/${recording.id}`} className="group grid gap-3 outline-none">
        <Thumb recording={recording} big={big} hover={hover} />
        <span className="flex gap-3 px-0.5">
          {lead && <Avatar user={lead} size="sm" className="mt-0.5" />}
          <span className="grid min-w-0 flex-1 gap-0.5 leading-tight">
            <b className={`truncate font-semibold group-hover:text-accent-ink ${big ? "text-[17px]" : "text-[14.5px]"}`}>
              {recording.title}
            </b>
            <span className="truncate text-[12.5px] text-mute">
              {lead?.name ?? "biip club"} · {plural(recording.people.length, "pessoa", "pessoas")} · {ago(recording.startedAt)}
            </span>
          </span>
        </span>
      </Href>
    </motion.div>
  );
}

function Gone({ recording }: { recording: Recording }) {
  return (
    <li>
      <Href href={`/gravacoes/${recording.id}`} className="group flex items-center gap-3 rounded-[14px] px-3 py-3 hover:bg-fill">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-mute">
          <Clock3 className="size-4" />
        </span>
        <span className="grid min-w-0 flex-1 leading-tight">
          <b className="truncate text-[14px] font-semibold">{recording.title}</b>
          <span className="text-[12.5px] text-mute">{day(recording.startedAt)} · vídeo indisponível</span>
        </span>
        {recording.recapReady && <Chip tone="accent">resumo guardado</Chip>}
        <ArrowUpRight className="size-4 shrink-0 text-faint group-hover:text-mute" />
      </Href>
    </li>
  );
}

/** Todas as gravações, da mais nova pra mais antiga. */
export function Recordings() {
  const list = useQuery(recordingsQuery);
  const playable = (list.data ?? []).filter((r) => r.playable);
  const gone = (list.data ?? []).filter((r) => !r.playable);
  return (
    <Shell title="Gravações">
      <PageHead title="Gravações" text="Os encontros da comunidade. Perdeu a call? Dá play aqui." />
      {list.isPending ? (
        <div className="grid gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-[18px] bg-fill" />
          ))}
        </div>
      ) : list.isError ? (
        <div className="card">
          <Empty title="Não deu pra carregar as gravações.">
            <Button onClick={() => list.refetch()}>Tentar de novo</Button>
          </Empty>
        </div>
      ) : !list.data.length ? (
        <div className="card">
          <Empty pose="writing" title="Nada gravado ainda.">
            O próximo evento aparece aqui quando acabar.
          </Empty>
        </div>
      ) : (
        <div className="grid gap-10">
          {playable.length > 0 && (
            <div className="grid grid-flow-dense gap-x-4 gap-y-7 sm:grid-cols-2 xl:grid-cols-4">
              {playable.map((r, i) => (
                <Vod key={r.id} recording={r} i={i} big={i === 0} />
              ))}
            </div>
          )}
          {gone.length > 0 && (
            <Section title="Só o resumo">
              <ul className="grid gap-0.5 card p-1.5">
                {gone.map((r) => (
                  <Gone key={r.id} recording={r} />
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </Shell>
  );
}

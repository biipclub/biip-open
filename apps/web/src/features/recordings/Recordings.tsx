import type { EventKind, Recording } from "@connect/shared";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import { ArenaPage } from "../../app/ArenaPage";
import { Art } from "../../components/Art";
import type { ArtName } from "../../components/pixelArt";
import { PixelButton } from "../../components/PixelButton";
import { clockTime, day, time, weekdayOf } from "../../lib/format";
import { recordingsQuery } from "../../lib/queries";
import { useWeather } from "../start/useWeather";
import { EMBLEM } from "../start/weather";
import { Cover, guestOf } from "./Cover";

type Reel = "todas" | "convidado" | "tersaas" | "outras";

const REELS: { id: Reel; label: string; art: ArtName }[] = [
  { id: "todas", label: "Todas", art: "claquete" },
  { id: "convidado", label: "Convidados", art: "coroa" },
  { id: "tersaas", label: "Terça de saas", art: "fogo" },
  { id: "outras", label: "Salas abertas", art: "porta" },
];

const reelOf = (kind: EventKind): Reel => (kind === "convidado" || kind === "tersaas" ? kind : "outras");

export function Recordings() {
  const list = useQuery(recordingsQuery);
  const [reel, setReel] = useState<Reel>("todas");
  const all = list.data ?? [];
  const reels = REELS.filter((r) => r.id === "todas" || all.some((x) => reelOf(x.kind) === r.id));
  const shown = reel === "todas" ? all : all.filter((r) => reelOf(r.kind) === reel);
  const [newest, ...rest] = shown;
  return (
    <ArenaPage back={{ href: "/arena", label: "Arena" }} title="Gravações">
      {newest ? (
        <div className="grid gap-12">
          <Premiere key={newest.id} recording={newest} />
          {reels.length > 2 && (
            <div role="group" aria-label="Filtrar gravações" className="flex flex-wrap justify-center gap-4">
              {reels.map((r) => (
                <PixelButton
                  key={r.id}
                  art={r.art}
                  tone={reel === r.id ? "wine" : "cream"}
                  aria-pressed={reel === r.id}
                  onClick={() => setReel(r.id)}
                >
                  {r.label}
                  <span className="opacity-60">{r.id === "todas" ? all.length : all.filter((x) => reelOf(x.kind) === r.id).length}</span>
                </PixelButton>
              ))}
            </div>
          )}
          {rest.length > 0 && (
            <ul className="flex flex-wrap justify-center gap-x-8 gap-y-14 pt-6">
              <AnimatePresence mode="popLayout">
                {rest.map((r, i) => (
                  <Tape key={r.id} recording={r} i={i} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      ) : (
        !list.isPending && (
          <div className="skin skin-plate mx-auto grid max-w-[460px] justify-items-center gap-6 px-8 pt-8 pb-10 text-center text-[17px] leading-snug font-medium">
            <Art name="claquete" live className="size-16" />
            {list.isError ? "Não deu pra carregar as gravações." : "Nada gravado ainda. O próximo evento aparece aqui quando acabar."}
            {list.isError && <PixelButton onClick={() => list.refetch()}>Tentar de novo</PixelButton>}
          </div>
        )
      )}
    </ArenaPage>
  );
}

const whenOf = (r: Recording) => `${weekdayOf(r.startedAt)}, ${day(r.startedAt)} às ${time(r.startedAt)}`;

function namesOf(r: Recording) {
  const guest = guestOf(r);
  if (guest) return guest.name;
  const names = r.people.map((p) => p.name.split(" ")[0]!);
  const shown = names.length > 3 ? [...names.slice(0, 2), `mais ${names.length - 2}`] : names;
  return new Intl.ListFormat("pt-BR").format(shown);
}

const titleOf = (r: Recording) => {
  const guest = guestOf(r);
  if (!guest) return r.title;
  const short = r.title.replace(new RegExp(`\\s*[-–,]?\\s*com ${guest.name}\\s*$`, "i"), "").trim();
  return short.length > 14 ? short : r.title;
};

function useWide() {
  const [wide, setWide] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const q = matchMedia("(min-width: 1024px)");
    const read = () => setWide(q.matches);
    q.addEventListener("change", read);
    return () => q.removeEventListener("change", read);
  }, []);
  return wide;
}

function Premiere({ recording: r }: { recording: Recording }) {
  const [on, setOn] = useState(false);
  const wide = useWide();
  const still = useReducedMotion();
  const { weather } = useWeather();
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      className="pt-8 lg:pt-12"
    >
      <Link
        to="/gravacoes/$id"
        params={{ id: r.id }}
        onPointerEnter={() => setOn(true)}
        onPointerLeave={() => setOn(false)}
        onFocus={() => setOn(true)}
        onBlur={() => setOn(false)}
        className="group relative block pixel-frame"
        style={{ background: "var(--sk1)" }}
      >
        <span className="relative block h-[300px] sm:h-[380px] lg:h-[450px]">
          <Cover recording={r} on={on} always scale={wide ? 4 : 3} sink={wide ? 0.27 : 0.32} at={wide ? 0.73 : 0.5} />
          <span className="pix skin skin-plate absolute! top-4 left-4 flex h-9 items-center gap-2 px-3 text-[20px] leading-none">
            <Art name={EMBLEM[weather.id]} live />
            Última gravação
          </span>
          <span className="pix absolute top-4 right-4 bg-[var(--sk1)] px-2.5 py-1.5 text-[20px] leading-none text-[#ffefc6] tabular">
            {r.playable ? clockTime(r.duration) : "Só o resumo"}
          </span>
        </span>
        <span className="skin skin-plate relative z-10 mx-3 -mt-8 mb-3 grid justify-items-start gap-4 px-6 pt-6 pb-8 lg:absolute! lg:bottom-9 lg:left-9 lg:m-0 lg:w-[min(47%,540px)] lg:px-8 lg:pt-7">
          <span className="grid gap-2.5">
            <b className="pix line-clamp-4 text-[38px] leading-[0.92] text-balance sm:text-[50px]">{titleOf(r)}</b>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-medium">
              <span className="pix skin skin-ribbon mr-1 flex h-[34px] items-center px-6 text-[21px] leading-none">{namesOf(r)}</span>
              <span className="first-letter:uppercase">{whenOf(r)}</span>
            </span>
          </span>
          <span
            className={`pix skin skin-main skin-press flex h-14 items-center gap-3 px-7 text-[28px] leading-none ${on ? "brightness-110" : ""}`}
          >
            <Art name="claquete" live={on} />
            {r.playable ? "Assistir" : "Ler o resumo"}
          </span>
        </span>
      </Link>
    </motion.div>
  );
}

function Holes({ on, side }: { on: boolean; side: "top" | "bottom" }) {
  return (
    <span
      aria-hidden
      className={`block h-[18px] ${on ? "film-run" : ""}`}
      style={{
        backgroundImage: "linear-gradient(90deg, transparent 6px, var(--film) 6px 18px, transparent 18px)",
        backgroundSize: "24px 9px",
        backgroundRepeat: "repeat-x",
        backgroundPosition: side === "top" ? "0 5px" : "0 4px",
      }}
    />
  );
}

function Tape({ recording: r, i }: { recording: Recording; i: number }) {
  const [on, setOn] = useState(false);
  const still = useReducedMotion();
  return (
    <motion.li
      layout={!still}
      initial={still ? false : { opacity: 0, y: 60, rotate: i % 2 ? 4 : -4 }}
      whileInView={{ opacity: 1, y: 0, rotate: 0 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
      viewport={{ once: true, margin: "-20px" }}
      transition={{ type: "spring", stiffness: 260, damping: 19, delay: (i % 3) * 0.07 }}
      className="w-full sm:w-[calc(50%-16px)] lg:w-[calc((100%-64px)/3)]"
    >
      <Link
        to="/gravacoes/$id"
        params={{ id: r.id }}
        onPointerEnter={() => setOn(true)}
        onPointerLeave={() => setOn(false)}
        onFocus={() => setOn(true)}
        onBlur={() => setOn(false)}
        className="group relative flex h-full flex-col pixel-frame transition-transform duration-200 hover:-translate-y-1.5"
        style={{ background: "var(--sk1)" }}
      >
        <Holes on={on} side="top" />
        <span className="relative mx-2 block aspect-[16/10]">
          <Cover recording={r} on={on} scale={2} sink={0.24} />
          <span className="pix absolute top-2.5 right-2.5 bg-[var(--sk1)] px-2 py-1 text-[17px] leading-none text-[#ffefc6] tabular">
            {r.playable ? clockTime(r.duration) : "Só o resumo"}
          </span>
          <span
            aria-hidden
            className={`skin skin-main absolute! bottom-3 left-3 grid size-11 place-items-center transition-[opacity,translate] duration-200 ${on ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
          >
            <Art name="claquete" live={on} />
          </span>
        </span>
        <Holes on={on} side="bottom" />
        <span className="grid flex-1 content-start gap-1.5 px-4 pt-3 pb-4" style={{ color: "#ffefc6" }}>
          <b className="pix line-clamp-2 text-[27px] leading-[0.95]">{titleOf(r)}</b>
          <span className="text-[14px] leading-snug font-medium">
            {namesOf(r)} <span className="opacity-60">· {whenOf(r)}</span>
          </span>
        </span>
      </Link>
    </motion.li>
  );
}

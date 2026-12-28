import "@fontsource-variable/caveat";
import { PencilSimple, VideoCamera, X } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { WALL_COLORS, noteMax, ownsNote, WALL, type WallColor, type WallNote } from "@connect/shared";
import { Shell } from "../../app/Shell";
import { Button } from "../../components/Button";
import { useGo } from "../../components/Href";
import { ApiError } from "../../lib/api";
import { askLogin } from "../../lib/gate";
import { roomsQuery, useAddNote, useDropNote, useMe, useMoveNote, wallQuery } from "../../lib/queries";
import { freeSpot } from "./spot";
import "./wall.css";

const WIDTH = { staff: 308, member: 210 };
const PINS = ["#2f9e4f", "#e9b91c", "#2b6fd6", "#d92b2b"];
const COLOR_NAMES: Record<WallColor, string> = { white: "branco", yellow: "amarelo", pink: "rosa", blue: "azul", green: "verde" };
const DAY = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" });

type Spot = Pick<WallNote, "x" | "y">;

const clamp = (n: number, min: number, max: number) => Math.round(Math.min(max, Math.max(min, n)));
const inside = (s: Spot): Spot => ({ x: clamp(s.x, -WALL.x, WALL.x), y: clamp(s.y, 0, WALL.y) });
const said = (e: unknown) => (e instanceof ApiError ? e.message : "não deu certo. tenta de novo?");

/** Número fixo por recado: a inclinação e o alfinete não mudam a cada visita. */
const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Arrastar um papel. Botões e o campo de texto continuam funcionando normalmente. */
function useDrag(at: Spot, onMove: (to: Spot) => void, onDrop?: (to: Spot) => void) {
  const from = useRef<{ px: number; py: number; at: Spot; to: Spot | null } | null>(null);
  const end = () => {
    const to = from.current?.to;
    from.current = null;
    if (to) onDrop?.(to);
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || (e.target as Element).closest("button, textarea")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = { px: e.clientX, py: e.clientY, at, to: null };
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const f = from.current;
      if (!f) return;
      const [dx, dy] = [e.clientX - f.px, e.clientY - f.py];
      if (!f.to && Math.hypot(dx, dy) < 4) return;
      f.to = inside({ x: f.at.x + dx, y: f.at.y + dy });
      onMove(f.to);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}

function Polaroid({ children }: { children: ReactNode }) {
  return (
    <div className="polaroid float-left -mt-9 mr-4 mb-1 -ml-6 w-[110px] -rotate-6 p-2 pb-6" aria-hidden="true">
      <div className="relative grid h-[96px] place-items-end justify-center overflow-hidden bg-[#14130f]">
        <span className="absolute top-0.5 left-2 text-[21px] text-white">{children}</span>
        <img src="/biipo/waving.webp" alt="" draggable={false} className="h-[70px] w-auto" />
      </div>
      <i className="pin -top-2 left-1/2" />
    </div>
  );
}

function Note({ note, onError }: { note: WallNote; onError: (said: string) => void }) {
  const me = useMe();
  const mine = ownsNote(me, note);
  const drop = useDropNote();
  const move = useMoveNote();
  const [at, setAt] = useState<Spot | null>(null);
  const [sure, setSure] = useState(false);
  const spot = at ?? note;
  const drag = useDrag(spot, setAt, (to) =>
    move.mutate({ id: note.id, ...to }, { onError: (e) => onError(said(e)), onSettled: () => setAt(null) }),
  );
  const seed = seedOf(note.id);
  const width = note.staff ? WIDTH.staff : WIDTH.member;
  const day = DAY.format(new Date(note.at)).replace(".", "").replace(" de ", " ");
  const by = note.author?.name ?? "biip.club";

  return (
    <article
      data-note
      data-color={note.color}
      data-staff={note.staff || undefined}
      aria-label={note.staff ? `recado da administração, por ${by}` : `recado de ${by}`}
      {...(mine ? drag : {})}
      style={{
        left: `calc(50% + ${spot.x - width / 2}px)`,
        top: spot.y,
        width,
        // O recado oficial fica sempre por cima dos outros.
        zIndex: note.staff ? 20 : 10,
        rotate: `${note.staff ? -1 : ((seed % 9) - 4) * 0.9}deg`,
      }}
      className={`note group absolute px-4 pt-7 pb-3 ${note.staff ? "min-h-[190px]" : "min-h-[150px]"} ${mine ? "cursor-grab touch-none select-none active:cursor-grabbing" : ""}`}
    >
      {note.staff ? (
        <Polaroid>{day}</Polaroid>
      ) : (
        <i className="pin -top-1.5 left-1/2 -ml-2.5" style={{ "--pin": PINS[seed % PINS.length] } as object} />
      )}
      <p className="note-says">{note.text}</p>
      <footer className="clear-both flex justify-between gap-2 pt-2 text-[18px] leading-tight opacity-70">
        <span className="truncate">{by}</span>
        {!note.staff && <time dateTime={note.at}>{day}</time>}
      </footer>
      {mine && (
        <button
          type="button"
          aria-label={sure ? "confirmar: tirar o recado" : "tirar o recado"}
          disabled={drop.isPending}
          onBlur={() => setSure(false)}
          onClick={() => (sure ? drop.mutate(note.id, { onError: (e) => onError(said(e)) }) : setSure(true))}
          className={`absolute top-1 right-1 grid h-7 min-w-7 place-items-center rounded-full font-sans text-[12px] font-medium transition-opacity ${sure ? "bg-danger px-2.5 text-white" : "bg-black/10 text-black/60 hover:bg-black/20 focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100"}`}
        >
          {sure ? "tirar?" : <X weight="bold" className="size-3.5" />}
        </button>
      )}
    </article>
  );
}

function Draft({ staff, start, onClose, onMove }: { staff: boolean; start: Spot; onClose: () => void; onMove: (to: Spot) => void }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState<WallColor>(staff ? "white" : "yellow");
  const [problem, setProblem] = useState<string | null>(null);
  const add = useAddNote();
  const paper = useRef<HTMLFormElement>(null);
  const drag = useDrag(start, onMove);
  const width = staff ? WIDTH.staff : 240;
  const max = noteMax(staff);

  useEffect(() => {
    paper.current?.scrollIntoView({ block: "nearest", inline: "center" });
    paper.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }, []);

  const send = () => {
    if (!text.trim() || add.isPending) return;
    add.mutate({ text, color, ...start }, { onSuccess: onClose, onError: (e) => setProblem(said(e)) });
  };

  return (
    <form
      ref={paper}
      {...drag}
      onSubmit={(e) => (e.preventDefault(), send())}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
      }}
      data-color={color}
      data-staff={staff || undefined}
      style={{ left: `calc(50% + ${start.x - width / 2}px)`, top: start.y, width, zIndex: 30 }}
      className="note absolute cursor-grab touch-none scroll-m-6 px-4 pt-7 pb-3 active:cursor-grabbing"
    >
      <i className="pin -top-1.5 left-1/2 -ml-2.5" />
      <textarea
        value={text}
        maxLength={max}
        rows={staff ? 5 : 4}
        onChange={(e) => setText(e.target.value)}
        placeholder="Escreve seu recado..."
        aria-label="seu recado"
        className="note-says resize-none outline-none placeholder:text-black/35"
      />
      <div className="flex items-center gap-1 pt-2 font-sans">
        {WALL_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`papel ${COLOR_NAMES[c]}`}
            aria-pressed={c === color}
            onClick={() => setColor(c)}
            data-color={c}
            className="note grid size-6 place-items-center rounded-full shadow-none! ring-1 ring-black/25 aria-pressed:ring-2 aria-pressed:ring-black/70"
          />
        ))}
        <span className="ml-auto text-[12px] text-black/55 tabular">{max - text.length}</span>
      </div>
      {problem && (
        <p role="alert" className="pt-2 font-sans text-[13px] text-[#a3271a]">
          {problem}
        </p>
      )}
      <div className="flex justify-between gap-2 pt-3 font-sans">
        <button type="button" onClick={onClose} className="h-9 rounded-full px-3 text-[13px] font-medium hover:bg-black/10">
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!text.trim() || add.isPending}
          className="h-9 press rounded-full bg-[#2b2722] px-4 text-[13px] font-semibold text-white disabled:opacity-40"
        >
          {add.isPending ? "Colando..." : "Colar"}
        </button>
      </div>
    </form>
  );
}

/** A página inicial: um quadro de cortiça onde todo mundo cola recado. */
export function Wall() {
  const me = useMe();
  const go = useGo();
  const wall = useQuery(wallQuery);
  const live = useQuery(roomsQuery).data?.find((r) => r.live);
  const view = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Spot | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const staff = me?.role === "admin";
  const notes = wall.data ?? [];

  // Em tela estreita o mural passa da borda: começa pelo meio, onde fica o recado oficial.
  useLayoutEffect(() => {
    const center = () => {
      const v = view.current!;
      v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2;
    };
    center();
    window.addEventListener("orientationchange", center);
    return () => window.removeEventListener("orientationchange", center);
  }, []);

  useEffect(() => {
    if (!problem) return;
    const t = setTimeout(() => setProblem(null), 5000);
    return () => clearTimeout(t);
  }, [problem]);

  const write = () => {
    if (!me?.onboarded) return askLogin("/wall");
    const v = view.current!;
    const middle = board.current!.clientWidth / 2;
    const taken = [...board.current!.querySelectorAll<HTMLElement>("[data-note]")].map((n) => ({
      left: n.offsetLeft - middle,
      top: n.offsetTop,
      width: n.offsetWidth,
      height: n.offsetHeight,
    }));
    const eye = { x: v.scrollLeft + v.clientWidth / 2 - middle, y: v.scrollTop + v.clientHeight / 2 };
    setDraft(freeSpot(taken, staff ? { width: WIDTH.staff, height: 330 } : { width: 240, height: 270 }, eye));
  };

  const lowest = Math.max(0, ...notes.map((n) => n.y), draft?.y ?? 0);

  return (
    <Shell title="Message wall" bleed>
      <h1 className="sr-only">Message wall</h1>
      <div className="wood h-full">
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <i aria-hidden="true" />
        <div className="relative h-full overflow-hidden">
          <div ref={view} className="cork h-full overflow-auto overscroll-contain" style={{ backgroundAttachment: "local" }}>
            <div ref={board} className="relative isolate min-h-full min-w-[1100px]" style={{ height: lowest + 420 }}>
              {/* Do mais antigo pro mais novo, pra o último colado ficar por cima. */}
              {[...notes].reverse().map((n) => (
                <Note key={n.id} note={n} onError={setProblem} />
              ))}
              {draft && <Draft staff={staff} start={draft} onMove={setDraft} onClose={() => setDraft(null)} />}
            </div>
          </div>
          <div aria-hidden="true" className="wall-light pointer-events-none absolute inset-0 z-10" />
          {wall.isError && !wall.data && (
            <div className="absolute inset-0 z-20 grid place-content-center justify-items-center gap-3">
              <p className="note px-5 py-4 text-[24px] font-semibold">Não deu pra abrir o mural.</p>
              <Button tone="primary" onClick={() => void wall.refetch()}>
                Tentar de novo
              </Button>
            </div>
          )}
          {wall.data && !notes.length && !draft && (
            <p className="note pointer-events-none absolute top-1/3 left-1/2 z-20 -translate-x-1/2 -rotate-2 px-6 py-5 text-[26px] font-semibold whitespace-nowrap">
              Cola o primeiro recado!
            </p>
          )}
          {problem && (
            <p role="alert" className="absolute inset-x-4 top-4 z-30 mx-auto w-fit rounded-full bg-danger px-4 py-2 text-[13px] text-white">
              {problem}
            </p>
          )}
          {!draft && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex justify-center gap-2 *:pointer-events-auto *:shadow-menu">
              <Button tone="inverse" size="lg" icon={PencilSimple} onClick={write}>
                Escrever
              </Button>
              <Button tone="primary" size="lg" icon={VideoCamera} onClick={() => go(live ? `/sala/${live.id}` : "/ao-vivo")}>
                {live ? "Entrar ao vivo" : "Ir pra call"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}

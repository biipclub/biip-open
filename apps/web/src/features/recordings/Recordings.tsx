import { Article, Play } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { Recording } from "@connect/shared";
import { ArenaPage } from "../../app/ArenaPage";
import { PixelButton } from "../../components/PixelButton";
import { clockTime, day, time, weekdayOf } from "../../lib/format";
import { recordingsQuery } from "../../lib/queries";
import { CREAM, INK, PIXEL_EDGE, PIXEL_FONT } from "../start/pixel";
import { Cover } from "./Cover";

/** Todas as gravações soltas, da mais nova pra mais antiga, com a última em destaque. */
export function Recordings() {
  const list = useQuery(recordingsQuery);
  const [newest, ...rest] = list.data ?? [];
  return (
    <ArenaPage back={{ href: "/arena", label: "Arena" }} title="Gravações">
      {newest ? (
        <div className="grid gap-8 sm:gap-10">
          <Newest recording={newest} />
          <ul className="flex flex-wrap justify-center gap-8">
            {rest.map((r) => (
              <li key={r.id} className="w-full sm:w-[calc(50%-16px)] lg:w-[calc((100%-64px)/3)]">
                <Tape recording={r} />
              </li>
            ))}
          </ul>
        </div>
      ) : (
        !list.isPending && (
          <div className="mx-auto grid max-w-[440px] justify-items-center gap-6 bg-chrome-fill px-8 py-8 text-center text-[16px] leading-snug font-medium pixel-frame">
            {list.isError ? "Não deu pra carregar as gravações." : "Nada gravado ainda. O próximo evento aparece aqui quando acabar."}
            {list.isError && <PixelButton onClick={() => list.refetch()}>Tentar de novo</PixelButton>}
          </div>
        )
      )}
    </ArenaPage>
  );
}

const whenOf = (r: Recording) => `${weekdayOf(r.startedAt)}, ${day(r.startedAt)} às ${time(r.startedAt)}`;

/** "Ana, Bruno e mais 4": só o primeiro nome, até três pessoas. */
function namesOf(r: Recording) {
  const names = r.people.map((p) => p.name.split(" ")[0]!);
  const shown = names.length > 3 ? [...names.slice(0, 2), `mais ${names.length - 2}`] : names;
  return new Intl.ListFormat("pt-BR").format(shown);
}

function Screen({ recording: r }: { recording: Recording }) {
  return (
    <span className="relative block aspect-video overflow-hidden">
      <Cover recording={r} />
      <span className="absolute top-3 right-3 bg-[#2a0c14] px-2 py-1 text-[13px] leading-none font-bold text-[#f6dcae] tabular">
        {r.playable ? clockTime(r.duration) : "Só o resumo"}
      </span>
    </span>
  );
}

const CARD = "group pixel-frame transition-transform hover:-translate-y-1";

/** A última gravação, em destaque no topo. */
function Newest({ recording: r }: { recording: Recording }) {
  const Icon = r.playable ? Play : Article;
  return (
    <Link
      to="/gravacoes/$id"
      params={{ id: r.id }}
      className={`${CARD} grid lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]`}
      style={{ background: CREAM, color: INK }}
    >
      <Screen recording={r} />
      <span className="grid content-center justify-items-start gap-5 px-5 pt-5 pb-7 sm:px-8 lg:gap-6">
        <span className="grid gap-2">
          <b
            className="line-clamp-4 text-[30px] leading-[1.05] font-bold [font-variant-ligatures:none] sm:text-[38px]"
            style={{ fontFamily: PIXEL_FONT }}
          >
            {r.title}
          </b>
          <span className="text-[16px] font-medium first-letter:uppercase">{whenOf(r)}</span>
        </span>
        {r.people.length > 0 && <span className="text-[16px] leading-snug font-medium">Com {namesOf(r)}</span>}
        <span
          className="flex h-12 items-center gap-2.5 bg-[#f0b445] px-5 text-[17px] font-bold transition-transform group-hover:-translate-y-0.5"
          style={{ boxShadow: PIXEL_EDGE }}
        >
          <Icon weight="fill" className="size-5" />
          {r.playable ? "Assistir" : "Ler o resumo"}
        </span>
      </span>
    </Link>
  );
}

function Tape({ recording: r }: { recording: Recording }) {
  return (
    <Link to="/gravacoes/$id" params={{ id: r.id }} className={`${CARD} block h-full`} style={{ background: CREAM, color: INK }}>
      <Screen recording={r} />
      <span className="grid gap-1 px-4 pt-3.5 pb-4 leading-tight">
        <b className="line-clamp-2 text-[18px] font-bold">{r.title}</b>
        <span className="text-[14px] font-medium first-letter:uppercase">{whenOf(r)}</span>
      </span>
    </Link>
  );
}

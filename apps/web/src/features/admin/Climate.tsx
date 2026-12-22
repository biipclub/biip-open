import { Users } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import type { WeatherId } from "@connect/shared";
import { Art } from "../../components/Art";
import { notify } from "../../components/Island";
import { api } from "../../lib/api";
import { keys, queryClient } from "../../lib/queries";
import { CREAM, pixelEdge } from "../start/pixel";
import { PLACES } from "../start/stage";
import { ART, WEATHERS } from "../start/weather";

export function Climate({ weather }: { weather: WeatherId | null }) {
  const set = useMutation({
    mutationFn: api.setWeather,
    onSuccess: (now) => queryClient.setQueryData(keys.platform, now),
    onError: (e) => notify(e.message, "warn"),
  });
  const chosen = set.isPending ? set.variables : weather;
  const card = (on: boolean) => ({
    className: "grid cursor-pointer text-left transition-transform hover:-translate-y-0.5",
    style: { boxShadow: on ? `${pixelEdge("var(--frame)", 4)}, ${pixelEdge("#ffca57", 8)}` : pixelEdge("var(--frame)", 4) },
    "aria-pressed": on,
  });
  return (
    <div className="overflow-y-auto px-6 pt-1 pb-10">
      <p className="max-w-[60ch] text-[15px] leading-snug font-medium">
        O tema muda pra todo mundo em até 20 segundos. Cada pessoa ainda pode trocar o dela, até você mudar aqui de novo.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        {WEATHERS.map((w) => (
          <button key={w.id} type="button" onClick={() => set.mutate(w.id)} {...card(chosen === w.id)}>
            <span
              className="grid h-24 place-items-center text-white sm:h-32"
              style={{ background: `url(/biip/mini/${PLACES[w.id].place.id}.webp) center / cover` }}
            >
              <Art name={ART[w.id]} />
            </span>
            <Name>{w.label}</Name>
          </button>
        ))}
        <button type="button" onClick={() => set.mutate(null)} {...card(chosen === null)}>
          <span className="grid h-24 place-items-center bg-chrome-hover sm:h-32" style={{ color: CREAM }}>
            <Users weight="fill" className="size-10" />
          </span>
          <Name>Cada um escolhe</Name>
        </button>
      </div>
    </div>
  );
}

function Name({ children }: { children: string }) {
  return (
    <b className="px-3 py-2.5 text-[15px] font-bold" style={{ background: "var(--plate-face)", color: "var(--plate-ink)" }}>
      {children}
    </b>
  );
}

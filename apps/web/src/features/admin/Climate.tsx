import { Users } from "@phosphor-icons/react";
import { useMutation } from "@tanstack/react-query";
import type { WeatherId } from "@connect/shared";
import { notify } from "../../components/Island";
import { api } from "../../lib/api";
import { keys, queryClient } from "../../lib/queries";
import { CREAM, INK, pixelEdge } from "../start/pixel";
import { WEATHERS, type Rgb } from "../start/weather";

/** O céu do clima em faixas, sem degradê liso. */
const bands = (sky: Rgb[]) =>
  `linear-gradient(${sky.map((c, i) => `rgb(${c.join(" ")}) ${(i / sky.length) * 100}% ${((i + 1) / sky.length) * 100}%`).join(", ")})`;

/** O tempo que faz no coliseu, pra todo mundo ao mesmo tempo. */
export function Climate({ weather }: { weather: WeatherId | null }) {
  const set = useMutation({
    mutationFn: api.setWeather,
    onSuccess: (now) => queryClient.setQueryData(keys.platform, now),
    onError: (e) => notify(e.message, "warn"),
  });
  const chosen = set.isPending ? set.variables : weather;
  const card = (on: boolean) => ({
    className: "grid cursor-pointer text-left transition-transform hover:-translate-y-0.5",
    style: { boxShadow: on ? `${pixelEdge(INK, 4)}, ${pixelEdge("#f0c35a", 8)}` : pixelEdge(INK, 4) },
    "aria-pressed": on,
  });
  return (
    <div className="overflow-y-auto px-6 pt-1 pb-10">
      <p className="max-w-[60ch] text-[15px] leading-snug font-medium">
        O clima muda na entrada, no login e na arena de todo mundo em até 20 segundos. Na entrada, cada pessoa ainda pode trocar o clima
        dela, até você mudar aqui de novo.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-6 md:grid-cols-4">
        {WEATHERS.map((w) => (
          <button key={w.id} type="button" onClick={() => set.mutate(w.id)} {...card(chosen === w.id)}>
            <span className="grid h-24 place-items-center text-white sm:h-32" style={{ background: bands(w.sky) }}>
              <w.icon weight="fill" className="size-10" />
            </span>
            <Name>{w.label}</Name>
          </button>
        ))}
        <button type="button" onClick={() => set.mutate(null)} {...card(chosen === null)}>
          <span className="grid h-24 place-items-center bg-[#7c2233] sm:h-32" style={{ color: CREAM }}>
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
    <b className="px-3 py-2.5 text-[15px] font-bold" style={{ background: CREAM, color: INK }}>
      {children}
    </b>
  );
}

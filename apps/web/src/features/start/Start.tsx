import { Play } from "@phosphor-icons/react";
import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { eventsQuery, keys, queryClient, roomsQuery } from "../../lib/queries";
import { Banner } from "./Banner";
import { Colosseum } from "./Colosseum";
import { Curved } from "./Curved";
import { enterArena } from "./enter";
import { CREAM, INK, PIXEL_EDGE, PIXEL_FONT, pixelEdge } from "./pixel";
import { useWeather } from "./useWeather";

const loadArena = () => import("../home/Home");
const loadLogin = () => import("../auth/Login");

/** Tela de início: o coliseu por fora, o botão do clima e a porta pra arena. */
export function Start() {
  const router = useRouter();
  const scene = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLElement>(null);
  const climate = useRef<HTMLButtonElement>(null);
  const entering = useRef(false);
  const { weather, change } = useWeather();

  useEffect(() => void Promise.allSettled([loadLogin(), loadArena()]), []);

  /** Adianta a próxima página (a arena, ou o login pra quem não entrou) no hover e enquanto a animação roda. */
  const prepare = async () => {
    await router.preloadRoute({ to: "/arena" }).catch(() => {});
    if (!queryClient.getQueryData(keys.session)) return;
    void queryClient.prefetchQuery(eventsQuery);
    void queryClient.prefetchQuery(roomsQuery);
  };

  const enter = async () => {
    if (entering.current) return;
    entering.current = true;
    try {
      await enterArena({
        scene: scene.current!,
        props: [sign.current!],
        ready: prepare(),
        go: () => router.navigate({ to: "/arena" }),
      });
    } finally {
      entering.current = false;
    }
  };

  return (
    <main className="relative grid min-h-svh place-items-center overflow-hidden bg-[#431022] px-6 py-4">
      <div ref={scene} className="absolute inset-0 origin-[50%_calc(var(--ground)-var(--art)*14)]">
        <Colosseum weather={weather} outside={climate} />
      </div>
      <section ref={sign} className="relative grid justify-items-center gap-5 text-center" style={{ color: CREAM }}>
        <Banner>
          <h1
            className="text-[min(60px,15vw)] leading-none font-bold whitespace-nowrap sm:text-[104px] [@media(max-height:480px)]:text-[64px]"
            style={{ fontFamily: PIXEL_FONT, textShadow: `0 6px 0 ${INK}` }}
          >
            <Curved text="biip.club" />
          </h1>
          <p
            className="max-w-[min(220px,60vw)] text-[18px] leading-snug font-medium text-balance sm:max-w-none sm:text-[24px]"
            style={{ textShadow: `0 2px 0 ${INK}` }}
          >
            <Curved text="A comunidade de quem vende online." tilt />
          </p>
        </Banner>
        <button
          type="button"
          onPointerEnter={() => void prepare()}
          onFocus={() => void prepare()}
          onClick={enter}
          className="mt-2 flex h-14 press cursor-pointer items-center gap-3 px-9 text-[18px] font-bold transition-transform hover:-translate-y-0.5 active:translate-y-1 sm:h-16 sm:text-[20px]"
          style={{ background: CREAM, color: INK, boxShadow: PIXEL_EDGE }}
        >
          <Play weight="fill" className="size-5" />
          Entrar na arena
        </button>
        {/* Fora do fluxo pra não empurrar o pano do centro. A porta da fachada fica logo abaixo dele. */}
        <button
          ref={climate}
          type="button"
          onClick={change}
          aria-label={`Mudar o clima. Agora: ${weather.label}`}
          className="absolute top-full mt-4 flex h-7 press cursor-pointer items-center gap-1.5 px-2.5 text-[13px] font-bold whitespace-nowrap before:absolute before:-inset-2"
          style={{ background: CREAM, color: INK, boxShadow: pixelEdge(INK, 3) }}
        >
          <weather.icon weight="fill" className="size-4" />
          <span aria-live="polite">{weather.label}</span>
        </button>
      </section>
    </main>
  );
}

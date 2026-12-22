import { useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { eventsQuery, keys, queryClient, roomsQuery } from "../../lib/queries";
import { Banner } from "./Banner";
import { Colosseum } from "./Colosseum";
import { Curved } from "./Curved";
import { enterArena } from "./enter";
import { CREAM, BRAND_FONT } from "./pixel";
import { Skies } from "./Skies";
import { Art } from "../../components/Art";
import { EMBLEM } from "./weather";
import { useWeather } from "./useWeather";

const loadArena = () => import("../home/Home");
const loadLogin = () => import("../auth/Login");

export function Start() {
  const router = useRouter();
  const scene = useRef<HTMLDivElement>(null);
  const sign = useRef<HTMLElement>(null);
  const entering = useRef(false);
  const { weather, pick } = useWeather();

  useEffect(() => void Promise.allSettled([loadLogin(), loadArena()]), []);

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
      <div ref={scene} className="absolute inset-0 origin-[50%_62%]">
        <Colosseum weather={weather} />
      </div>
      <section ref={sign} className="relative grid justify-items-center gap-5 text-center" style={{ color: CREAM }}>
        <Banner weather={weather.id}>
          <h1
            className="text-[min(60px,15vw)] leading-none font-bold whitespace-nowrap sm:text-[104px] [@media(max-height:480px)]:text-[64px]"
            style={{ fontFamily: BRAND_FONT, textShadow: "0 6px 0 var(--drop)" }}
          >
            <Curved text="biip.club" />
          </h1>
          <p
            className="max-w-[min(220px,60vw)] text-[18px] leading-snug font-medium text-balance sm:max-w-none sm:text-[24px]"
            style={{ textShadow: "0 2px 0 var(--drop)" }}
          >
            <Curved text="A comunidade de quem vende online." tilt />
          </p>
        </Banner>
        <button
          type="button"
          onPointerEnter={() => void prepare()}
          onFocus={() => void prepare()}
          onClick={enter}
          className="skin skin-main skin-press pix z-[1] mt-2 flex h-14 cursor-pointer items-center gap-3 px-9 text-[28px] leading-none sm:h-16 sm:text-[32px]"
        >
          <Art name={EMBLEM[weather.id]} live />
          Entrar na arena
        </button>
        <div className="absolute top-full z-[1] mt-7">
          <Skies weather={weather} onPick={pick} />
        </div>
      </section>
    </main>
  );
}

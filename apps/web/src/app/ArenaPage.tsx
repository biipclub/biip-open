import { ArrowLeft } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useGo } from "../components/Href";
import { Notes } from "../components/Island";
import { PixelButton } from "../components/PixelButton";
import { Colosseum } from "../features/start/Colosseum";
import { INK, PIXEL_FONT } from "../features/start/pixel";
import { SkyButton } from "../features/start/SkyButton";
import { useWeather } from "../features/start/useWeather";
import { useTitle } from "../lib/useTitle";

export function ArenaPage({ back, title, children }: { back: { href: string; label: string }; title?: string; children: ReactNode }) {
  const go = useGo();
  const { weather } = useWeather();
  useTitle(title ?? back.label);
  return (
    <main data-theme="dark" className="arena-chrome relative min-h-svh bg-[#431022] text-text">
      <div className="fixed inset-0 overflow-hidden">
        <Colosseum weather={weather} />
      </div>
      <div className="relative mx-auto grid max-w-[1240px] gap-8 px-6 pt-6 pb-24 sm:gap-10 sm:px-8">
        <header className="relative z-20 grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <PixelButton icon={ArrowLeft} onClick={() => go(back.href)} className="justify-self-start max-sm:px-3">
            <span className={title ? "max-sm:sr-only" : ""}>{back.label}</span>
          </PixelButton>
          {title && (
            <h1
              className="text-[42px] leading-none [font-variant-ligatures:none] sm:text-[66px]"
              style={{ fontFamily: PIXEL_FONT, textShadow: `0 4px 0 ${INK}` }}
            >
              {title}
            </h1>
          )}
          <div className="col-start-3 justify-self-end">
            <SkyButton />
          </div>
        </header>
        {children}
      </div>
      <Notes />
    </main>
  );
}

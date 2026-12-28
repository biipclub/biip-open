import { useRouterState } from "@tanstack/react-router";
import { motion } from "motion/react";
import { useEffect, useState, type ReactNode } from "react";
import { WhatsApp } from "../features/home/WhatsApp";
import { Profile } from "../features/profile/Profile";
import { useLogout, useMe } from "../lib/queries";
import { setPrefs, usePrefs } from "../lib/prefs";
import { useMedia } from "../lib/useMedia";
import { useTitle } from "../lib/useTitle";
import { Island, Notes } from "../components/Island";
import { Bulge } from "./Bulge";
import { Dome, useIslandNotch } from "./Dome";
import { IslandIdle, IslandPeek } from "./Now";
import { useLogoutConfirm } from "./LogoutConfirm";
import { Rail, TabBar, type Modals } from "./Rail";
import { TopBar } from "./TopBar";

/** Toda página fora da call: a barra de cima, o menu do lado (embaixo no celular) e o conteúdo no meio. */
export function Shell({
  title,
  bleed = false,
  children,
}: {
  title: string;
  /** O conteúdo ocupa o painel inteiro e cuida da própria rolagem. */
  bleed?: boolean;
  children: ReactNode;
}) {
  useTitle(title);
  const { navExpanded } = usePrefs();
  const wide = useMedia("(min-width: 768px)");
  const path = useRouterState({ select: (s) => s.location.pathname });

  const { notch, dome, island, fit } = useIslandNotch([wide, navExpanded]);

  useEffect(() => {
    dome.current?.scrollTo({ top: 0 });
  }, [path]);

  const me = useMe();
  const leave = useLogoutConfirm(useLogout());
  const [open, setOpen] = useState<Modals | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-chrome">
      <TopBar
        center={
          <div ref={island}>
            <Island notch idle={<IslandIdle compact={!wide} />} peek={wide ? <IslandPeek /> : undefined} onSize={fit} />
          </div>
        }
        railed={wide}
        expanded={navExpanded}
        onToggle={() => setPrefs({ navExpanded: !navExpanded })}
        onOpen={setOpen}
        onLogout={leave.ask}
      />
      <div
        className="relative grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] overflow-hidden bg-chrome text-chrome-text"
        style={{ gridTemplateColumns: wide ? `${navExpanded ? 232 : 76}px minmax(0,1fr)` : undefined }}
      >
        {wide && <Rail onLogout={leave.ask} onOpen={setOpen} expanded={navExpanded} bulge />}
        <div className="relative grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] md:pr-2 md:pb-2">
          <div className="h-3.5" aria-hidden="true" />

          <Dome ref={dome} notch={notch} corner={wide ? 28 : 24} className={wide ? "" : "mx-1.5"}>
            <motion.main
              key={path}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className={
                bleed
                  ? "h-full px-2 pt-10 pb-2 text-text md:px-3 md:pb-3"
                  : "mx-auto w-full max-w-[1280px] px-4 pt-14 pb-16 text-text sm:px-8 md:pt-16"
              }
            >
              {children}
            </motion.main>
          </Dome>

          {!wide && <TabBar onOpen={setOpen} />}
        </div>
        {wide && <Bulge panel={dome} route={path} expanded={navExpanded} />}
      </div>
      {/* No celular os avisos ficam acima da barra de baixo. */}
      <div className="contents max-md:[--notes-up:72px]">
        <Notes />
      </div>
      {open === "group" && <WhatsApp onClose={close} />}
      {open === "profile" && me && <Profile me={me} onClose={close} />}
      {leave.sheet}
    </div>
  );
}

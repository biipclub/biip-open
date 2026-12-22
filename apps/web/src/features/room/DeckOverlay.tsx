import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { SCENES, type Outfit, type RoomState, type SceneId } from "@connect/shared";
import { Character } from "../../components/Character";
import { Dusk } from "../../components/Dusk";
import { CREAM, INK, PIXEL_FONT } from "../start/pixel";

/** Recebeu agora (não é efeito velho de quem entrou depois): roda uma vez por `at`. */
function useFresh(at: number | undefined, ms: number) {
  const [live, setLive] = useState<number | null>(null);
  useEffect(() => {
    if (!at || Date.now() - at > ms + 30_000) return;
    setLive(at);
    const t = setTimeout(() => setLive((v) => (v === at ? null : v)), ms);
    return () => clearTimeout(t);
  }, [at, ms]);
  return live;
}

const CAST: Record<SceneId, Outfit> = {
  starting: { head: "centuriao", clothes: "armadura", hand: "estandarte" },
  brb: { clothes: "toga", hand: "calice" },
  ending: { head: "louros", clothes: "toga", cape: "vermelha" },
};

/** Do escuro lá em cima até a luz do chão da arena. */
const DUSK = ["#2a0c14", "#38101c", "#4a1424", "#64172a", "#822638"];
export interface Box {
  w: number;
  h: number;
}

/**
 * O que o deck põe por cima da call: tela fixa (intervalo etc.) e efeitos de passagem.
 * `box` é o tamanho do bloco de quadros, centrado no palco; sem ele, cobre o palco inteiro.
 */
export function DeckOverlay({ state, box }: { state: RoomState | null; box: Box | null }) {
  const scene = state?.scene ? SCENES.find((s) => s.id === state.scene!.id) : null;
  const fx = state?.fx;
  const wipe = useFresh(fx?.id === "wipe" ? fx.at : undefined, 1600);
  const confetti = useFresh(fx?.id === "confetti" ? fx.at : undefined, 2200);
  const countdown = useFresh(fx?.id === "countdown" ? fx.at : undefined, 3000);
  return (
    <div
      className="pointer-events-none absolute inset-0 z-[25] m-auto text-center"
      style={{ containerType: "size", width: box?.w, height: box?.h, fontFamily: PIXEL_FONT, color: CREAM }}
    >
      <AnimatePresence>
        {scene && (
          <motion.div
            key={scene.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 grid place-items-center pixel-frame"
          >
            <Dusk colors={DUSK} />
            <div className="relative grid justify-items-center gap-[3cqh] px-[4cqw]">
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                className="w-[min(44cqh,40cqw)]"
              >
                <Character outfit={CAST[scene.id]} clay="mustard" className="w-full" />
              </motion.div>
              <b className="text-[clamp(20px,min(9cqw,15cqh),88px)] leading-none font-bold" style={{ textShadow: `0 4px 0 ${INK}` }}>
                {scene.title}
              </b>
              <p className="font-sans text-[clamp(13px,min(3cqw,5cqh),22px)] leading-snug font-medium">{scene.text}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {wipe && (
        <div className="absolute inset-0 overflow-hidden">
          <motion.div
            key={wipe}
            initial={{ x: "-110%" }}
            animate={{ x: ["-110%", "0%", "0%", "110%"] }}
            transition={{ duration: 1.5, times: [0, 0.35, 0.65, 1], ease: "easeInOut" }}
            className="absolute inset-0 grid place-items-center border-x-[12px] border-[#eda84e] bg-[#7a1d2c]"
          >
            <b className="text-[clamp(28px,min(14cqw,24cqh),120px)] leading-none font-bold" style={{ textShadow: `0 5px 0 ${INK}` }}>
              biip.club
            </b>
          </motion.div>
        </div>
      )}
      {confetti && <Confetti key={confetti} />}
      {countdown &&
        [3, 2, 1].map((n, i) => (
          <motion.b
            key={`${countdown}-${n}`}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.1, 1, 1.4] }}
            transition={{ duration: 0.95, delay: i, times: [0, 0.2, 0.7, 1] }}
            className="absolute inset-0 grid place-items-center text-[min(60cqh,60cqw)] leading-none font-bold text-[#ffd98a]"
            style={{ textShadow: `0 8px 0 ${INK}` }}
          >
            {n}
          </motion.b>
        ))}
    </div>
  );
}

const CONFETTI = ["#ffd98a", "#eda84e", "#c23c3e", "#f6dcae", "#6f9f3f", "#a06ad0"];

/**
 * Confete na tela toda (não só no vídeo): vai pro body, ou pro elemento em tela cheia quando tiver um,
 * senão ficaria escondido atrás da tela cheia.
 */
function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 140 }, (_, i) => ({
        x: Math.random() * 100,
        drift: (Math.random() - 0.5) * 30,
        delay: Math.random() * 0.35,
        fall: 0.9 + Math.random() * 0.6,
        color: CONFETTI[i % CONFETTI.length],
        size: 4 * (2 + Math.floor(Math.random() * 3)),
      })),
    [],
  );
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[200] overflow-hidden">
      {bits.map((b, i) => (
        <motion.i
          key={i}
          initial={{ y: "-5vh", x: 0, opacity: 1 }}
          animate={{ y: "105vh", x: `${b.drift}vw`, opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: b.fall, delay: b.delay, ease: [0.3, 0, 0.8, 1] }}
          className="absolute top-0 block"
          style={{ left: `${b.x}%`, width: b.size, height: b.size, background: b.color }}
        />
      ))}
    </div>,
    document.fullscreenElement ?? document.body,
  );
}

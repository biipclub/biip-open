import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { SCENES, type RoomState, type SceneId } from "@connect/shared";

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

const CAST: Record<SceneId, string> = {
  starting: "/biipo/celebrating.webp",
  brb: "/biipo/phone.webp",
  ending: "/biipo/waving.webp",
};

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
      style={{ containerType: "size", width: box?.w, height: box?.h }}
    >
      <AnimatePresence>
        {scene && (
          <motion.div
            key={scene.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="absolute inset-0 grid place-items-center rounded-[22px] bg-[radial-gradient(120%_140%_at_0%_100%,rgb(240_195_90/0.28),transparent_55%),radial-gradient(120%_140%_at_100%_0%,rgb(127_209_151/0.16),transparent_50%),rgb(21_20_18/0.55)] text-[#efebe4] backdrop-blur-2xl [text-shadow:0_2px_18px_rgb(0_0_0/0.6)]"
          >
            <div className="relative grid justify-items-center gap-[3cqh] px-[4cqw]">
              <motion.img
                src={CAST[scene.id]}
                alt=""
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
                className="h-[min(44cqh,40cqw)] w-auto"
              />
              <b className="display text-[clamp(20px,min(9cqw,15cqh),88px)] leading-none font-bold tracking-tight">{scene.title}</b>
              <p className="text-[clamp(13px,min(3cqw,5cqh),22px)] leading-snug text-[#efebe4]/70">{scene.text}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {wipe && (
        <div className="absolute inset-0 overflow-hidden rounded-[22px]">
          <motion.div
            key={wipe}
            initial={{ x: "-110%" }}
            animate={{ x: ["-110%", "0%", "0%", "110%"] }}
            transition={{ duration: 1.5, times: [0, 0.35, 0.65, 1], ease: "easeInOut" }}
            className="absolute inset-0 grid place-items-center bg-[#f0c35a]"
          >
            <img src="/biipo/logo-180.png" alt="" className="h-[min(40cqh,40cqw)] w-auto" />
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
            className="absolute inset-0 grid place-items-center display text-[min(60cqh,60cqw)] leading-none font-bold text-[#f0c35a] drop-shadow-[0_10px_30px_rgb(0_0_0/0.6)]"
          >
            {n}
          </motion.b>
        ))}
    </div>
  );
}

const CONFETTI = ["#f0c35a", "#ff5c5c", "#4ee08a", "#5cc8ff", "#b48cff", "#ff7ad9"];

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
        spin: (Math.random() - 0.5) * 1080,
        color: CONFETTI[i % CONFETTI.length],
        size: 7 + Math.random() * 7,
      })),
    [],
  );
  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[200] overflow-hidden">
      {bits.map((b, i) => (
        <motion.i
          key={i}
          initial={{ y: "-5vh", x: 0, rotate: 0, opacity: 1 }}
          animate={{ y: "105vh", x: `${b.drift}vw`, rotate: b.spin, opacity: [1, 1, 0.9, 0] }}
          transition={{ duration: b.fall, delay: b.delay, ease: [0.3, 0, 0.8, 1] }}
          className="absolute top-0 block h-3.5 rounded-[2px]"
          style={{ left: `${b.x}%`, width: b.size, background: b.color }}
        />
      ))}
    </div>,
    document.fullscreenElement ?? document.body,
  );
}

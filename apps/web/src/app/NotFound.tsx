import { motion } from "motion/react";
import { useGo } from "../components/Href";
import { pose } from "../components/clay";
import { Button } from "../components/Button";
import { Shell } from "./Shell";

function Sign() {
  const stripes = "repeating-linear-gradient(-45deg, #151412 0 14px, #f0c35a 14px 28px)";
  return (
    <div className="relative h-[300px] w-[260px] shrink-0 sm:h-[360px] sm:w-[310px]" aria-hidden="true">
      <div
        className="absolute inset-x-6 top-2 bottom-0 origin-bottom -skew-x-6 bg-[#b88a2c]"
        style={{ clipPath: "polygon(22% 0, 78% 0, 100% 100%, 0 100%)" }}
      />
      <motion.div
        initial={{ rotate: -6, y: 18, opacity: 0 }}
        animate={{ rotate: -3, y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 160, damping: 14 }}
        className="absolute inset-0 grid origin-bottom grid-rows-[38px_1fr_38px] overflow-hidden bg-[#f0c35a] text-[#151412] shadow-[0_40px_80px_-30px_rgb(0_0_0/0.7)]"
        style={{ clipPath: "polygon(20% 0, 80% 0, 100% 100%, 0 100%)" }}
      >
        <i style={{ background: stripes }} />
        <div className="grid content-center justify-items-center gap-1 px-14 text-center">
          <span className="text-[11px] font-bold tracking-[0.2em] uppercase opacity-70">atenção</span>
          <b className="display text-[78px] leading-none font-bold tracking-tight sm:text-[92px]">404</b>
          <span className="text-[11.5px] leading-tight font-semibold uppercase">página não encontrada</span>
        </div>
        <i style={{ background: stripes }} />
      </motion.div>
      <motion.img
        src={pose("magnifier")}
        alt=""
        initial={{ x: 40, opacity: 0 }}
        animate={{ x: 0, opacity: 1, rotate: [0, -4, 0, 4, 0] }}
        transition={{
          x: { delay: 0.25, type: "spring", stiffness: 140, damping: 16 },
          opacity: { delay: 0.25 },
          rotate: { duration: 4, repeat: Infinity, ease: "easeInOut" },
        }}
        className="absolute -right-16 bottom-0 h-40 w-auto drop-shadow-[0_20px_30px_rgb(0_0_0/0.45)] sm:-right-20 sm:h-48"
      />
    </div>
  );
}

/** Endereço que não existe. */
export function NotFound() {
  const go = useGo();
  return (
    <Shell title="Página não encontrada">
      <div className="flex min-h-[60svh] flex-col items-center justify-center gap-12 lg:flex-row lg:gap-32">
        <Sign />
        <div className="grid justify-items-center gap-2 text-center lg:justify-items-start lg:text-left">
          <h1 className="display text-[28px] leading-tight font-semibold sm:text-[32px]">Essa página não existe</h1>
          <p className="max-w-[36ch] text-[15px] text-mute">O link pode estar errado ou a página saiu do ar.</p>
          <Button tone="primary" size="lg" className="mt-4" onClick={() => go("/")}>
            Voltar pro início
          </Button>
        </div>
      </div>
    </Shell>
  );
}

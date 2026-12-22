import { motion } from "motion/react";
import type { PresenceSticker as Presence } from "@connect/shared";
import { PresenceSticker } from "../../components/PresenceSticker";
import { SPOTLIGHT } from "../home/spotlight";

const BRT = { timeZone: "America/Sao_Paulo" } as const;

export function ticketsOf(stickers: Presence[]) {
  return stickers.flatMap((s) => {
    const spot = SPOTLIGHT[s.eventId];
    if (!spot?.photo || !spot.sticker) return [];
    const at = new Date(s.startsAt);
    return [
      {
        ...s,
        ...spot.sticker,
        photo: spot.photo,
        series: spot.eyebrow,
        date: at.toLocaleDateString("pt-BR", { ...BRT, day: "2-digit", month: "2-digit" }).replace("/", "."),
        year: at.toLocaleDateString("pt-BR", { ...BRT, year: "numeric" }),
      },
    ];
  });
}

export function Tickets({ stickers, width, className = "" }: { stickers: Presence[]; width: number; className?: string }) {
  const shown = ticketsOf(stickers);
  if (!shown.length) return null;
  return (
    <div className={`flex flex-wrap items-center ${className}`}>
      {shown.map((t, i) => (
        <motion.span
          key={t.eventId}
          initial={{ scale: 0.6, rotate: 0, opacity: 0 }}
          animate={{ scale: 1, rotate: i % 2 ? 3 : -4, opacity: 1 }}
          whileHover={{ rotate: 0, scale: 1.05 }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: i * 0.06 }}
        >
          <PresenceSticker
            guest={t.guest}
            photo={t.photo}
            framing={t.framing}
            color={t.color}
            series={t.series}
            date={t.date}
            year={t.year}
            width={width}
            delay={i * 0.7}
          />
        </motion.span>
      ))}
    </div>
  );
}

import type { WeatherId } from "@connect/shared";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Art } from "../../components/Art";
import type { ArtName } from "../../components/pixelArt";
import type { Spot, Spots, Way } from "../start/stage";
import { Omen } from "./Omen";
import { WhatsApp } from "./WhatsApp";

const SIGN = "pix skin skin-ribbon flex h-[34px] items-center justify-center gap-1.5 px-7 text-[22px] leading-none whitespace-nowrap";

interface DoorProps {
  mood: WeatherId;
  spot: Spot;
  way: Way;
  side: -1 | 1;
  scale: number;
  nudge: number;
  sign: string;
  art: ArtName;
  onClick: () => void;
}

function Door({ mood, spot, way, side, scale, nudge, sign, art, onClick }: DoorProps) {
  const [on, setOn] = useState(false);
  const [kick, setKick] = useState(0);
  const still = useReducedMotion();
  return (
    <button
      type="button"
      onPointerEnter={() => setOn(true)}
      onPointerLeave={() => setOn(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOn(true)}
      onBlur={() => setOn(false)}
      onClick={() => {
        setOn(true);
        setKick((n) => n + 1);
        onClick();
      }}
      className={`group absolute cursor-pointer before:absolute before:-inset-x-6 before:-top-6 before:-bottom-16 ${on ? "z-10" : ""}`}
      style={spot}
    >
      <Omen mood={mood} on={on} kick={kick} half={way.half} tall={way.tall} side={side} scale={scale} />
      <span className="absolute top-[calc(100%+22px)] left-1/2 -translate-x-1/2" style={{ marginLeft: nudge }}>
        <motion.span
          key={mood}
          className="block"
          initial={still ? false : { y: -46, opacity: 0, rotate: side * 7 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 13, delay: side < 0 ? 0.25 : 0.4 }}
        >
          <span className={`${SIGN} transition-transform duration-200 group-hover:translate-y-1 group-hover:scale-[1.06]`}>
            <Art name={art} />
            {sign}
          </span>
        </motion.span>
      </span>
    </button>
  );
}

export function Doors({
  mood,
  spots,
  ways,
  onRecordings,
}: {
  mood: WeatherId;
  spots: Spots;
  ways: [Way, Way];
  onRecordings: (spot: Spot) => void;
}) {
  const nudge = Math.max(0, 142 - spots.left.left - spots.left.width / 2);
  const [group, setGroup] = useState(false);
  const doors = [
    {
      side: -1 as const,
      way: ways[0],
      spot: spots.left,
      sign: "Grupo do WhatsApp",
      short: "Grupo",
      nudge,
      art: "balao" as const,
      onClick: () => void setTimeout(() => setGroup(true), 420),
    },
    {
      side: 1 as const,
      way: ways[1],
      spot: spots.right,
      sign: "Gravações",
      short: "Gravações",
      nudge: -nudge,
      art: "claquete" as const,
      onClick: () => onRecordings(spots.right),
    },
  ];
  return (
    <>
      {spots.wide ? (
        doors.map(({ short: _, ...d }) => <Door key={d.sign} mood={mood} scale={spots.scale} {...d} />)
      ) : (
        <div className="absolute inset-x-6 bottom-7 grid grid-cols-2 gap-5">
          {doors.map((d) => (
            <button
              key={d.sign}
              type="button"
              onClick={() => (d.side < 0 ? setGroup(true) : onRecordings(spots.gate))}
              className={`${SIGN} skin-press h-10 cursor-pointer px-3`}
            >
              <Art name={d.art} />
              {d.short}
            </button>
          ))}
        </div>
      )}
      {group && <WhatsApp onClose={() => setGroup(false)} />}
    </>
  );
}

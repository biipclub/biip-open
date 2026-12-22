import { motion } from "motion/react";
import { still } from "./motion";

const COLORS = ["#E7B23F", "#EE8467", "#8FA67F", "#5DB6DA", "#E08144", "#AE93D6", "#D86A63", "#f4f1f0"];

export function Crumbs({ count = 46, className = "" }: { count?: number; className?: string }) {
  if (still()) return null;
  return (
    <div className={`pointer-events-none absolute inset-x-0 top-[42%] h-0 ${className}`} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const x = side * (40 + ((i * 53) % 46) * 1.1);
        const peak = -(26 + ((i * 37) % 30));
        return (
          <motion.i
            key={i}
            className="absolute left-1/2 rounded-[3px]"
            style={{ width: 7 + (i % 3) * 3, height: 10 + (i % 4) * 3, background: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 0 }}
            animate={{
              x: `${x}vw`,
              y: [`0vh`, `${peak}vh`, `${60 + (i % 7) * 6}vh`],
              rotate: side * (200 + i * 23),
              opacity: [0, 1, 1, 0],
            }}
            transition={{ duration: 2.2 + (i % 5) * 0.18, ease: [0.2, 0.7, 0.4, 1], times: [0, 0.3, 1], delay: (i % 6) * 0.03 }}
          />
        );
      })}
    </div>
  );
}

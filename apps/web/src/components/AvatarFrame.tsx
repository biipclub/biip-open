import { useId } from "react";
import { useReducedMotion } from "motion/react";

const SHELL = "#0b1a10";
export const HOST_GREEN = "#2fe06a";
const CREAM = "#fffdf7";
const MONO = { fontFamily: "var(--font-mono, ui-monospace, monospace)" } as const;
const RING = 57;
const AROUND = 2 * Math.PI * RING;

export function AvatarFrame({ px, handle, color = HOST_GREEN }: { px: number; handle: string; color?: string }) {
  const uid = `frame${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const still = useReducedMotion();
  if (px < 52) return null;
  const line = `const host = "${handle}"; // quinta convida · `;
  return (
    <svg
      aria-hidden="true"
      viewBox="-22 -22 144 144"
      className="pointer-events-none absolute overflow-visible"
      style={{ left: "-22%", top: "-22%", width: "144%", height: "144%" }}
    >
      <defs>
        <path id={`${uid}-orbit`} d={`M 50 ${50 - RING} A ${RING} ${RING} 0 1 1 49.99 ${50 - RING}`} />
      </defs>
      <circle cx="50" cy="50" r={RING} fill="none" stroke={SHELL} strokeWidth="15" />
      <circle cx="50" cy="50" r="50.6" fill="none" stroke={color} strokeWidth="1.6" />
      <circle cx="50" cy="50" r="64.4" fill="none" stroke={color} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="1.2 3" />
      <g>
        <text {...MONO} fontSize="7.4" fontWeight={700} fill={color} dominantBaseline="central">
          <textPath href={`#${uid}-orbit`} textLength={AROUND - 4} lengthAdjust="spacing">
            {line}
            <tspan fill={CREAM} fillOpacity="0.55">
              {line}
            </tspan>
          </textPath>
        </text>
        {!still && (
          <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="360 50 50" dur="40s" repeatCount="indefinite" />
        )}
      </g>
      <g transform="translate(93 94) rotate(-12)">
        <rect x="-25.5" y="-11" width="51" height="22" rx="7.5" fill={CREAM} />
        <rect x="-23" y="-8.5" width="46" height="17" rx="5.5" fill={SHELL} stroke={color} strokeWidth="1.4" />
        <text x="-2.5" textAnchor="middle" dominantBaseline="central" {...MONO} fontSize="8.6" fontWeight={800} fill={color}>
          {"<host/>"}
        </text>
        <rect x="15.2" y="-4.6" width="3.6" height="9.2" rx="0.8" fill={color}>
          {!still && <animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.1s" repeatCount="indefinite" />}
        </rect>
      </g>
    </svg>
  );
}

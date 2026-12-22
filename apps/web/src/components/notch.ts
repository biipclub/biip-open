import { useLayoutEffect, useRef, useState } from "react";

const CORNER = 22;
const BEND = 12;
const GAP = 6;

interface Size {
  w: number;
  h: number;
}

export function notched(box: Size, top: Size | null, end: Size, r = CORNER, k = BEND, round = false, inner = k) {
  const { w: W, h: H } = box;
  if (!W || !H) return "";
  const c = top ? (top.w - GAP) / 2 : 0;
  const R = c + GAP;
  const reach = c + Math.sqrt((R + k) ** 2 - (k - c) ** 2);
  const touch = [c + (R * (reach - c)) / (R + k), c + (R * (k - c)) / (R + k)];
  const start = top ? (round ? reach : top.w + k) : r;
  return [
    `M ${start} 0 L ${W - r} 0 A ${r} ${r} 0 0 1 ${W} ${r}`,
    `L ${W} ${H - end.h - k} A ${k} ${k} 0 0 1 ${W - k} ${H - end.h}`,
    `L ${W - end.w + inner} ${H - end.h} A ${inner} ${inner} 0 0 0 ${W - end.w} ${H - end.h + inner}`,
    `L ${W - end.w} ${H - k} A ${k} ${k} 0 0 1 ${W - end.w - k} ${H}`,
    `L ${r} ${H} A ${r} ${r} 0 0 1 0 ${H - r}`,
    ...(top && round
      ? [
          `L 0 ${reach} A ${k} ${k} 0 0 1 ${touch[1]} ${touch[0]}`,
          `A ${R} ${R} 0 0 0 ${touch[0]} ${touch[1]}`,
          `A ${k} ${k} 0 0 1 ${reach} 0 Z`,
        ]
      : top
        ? [
            `L 0 ${top.h + k} A ${k} ${k} 0 0 1 ${k} ${top.h}`,
            `L ${top.w - k} ${top.h} A ${k} ${k} 0 0 0 ${top.w} ${top.h - k}`,
            `L ${top.w} ${k} A ${k} ${k} 0 0 1 ${top.w + k} 0 Z`,
          ]
        : [`L 0 ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`]),
  ].join(" ");
}

export function useNotch(corner = CORNER, bend = BEND, round = false, inner = bend) {
  const box = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const [d, setD] = useState("");

  useLayoutEffect(() => {
    const el = box.current;
    const a = top.current;
    const b = end.current;
    if (!el || !b) return;
    const read = () =>
      setD(
        notched(
          { w: el.offsetWidth, h: el.offsetHeight },
          a ? { w: a.offsetWidth + GAP, h: a.offsetHeight + GAP } : null,
          { w: b.offsetWidth + GAP, h: b.offsetHeight + GAP },
          corner,
          bend,
          round,
          inner,
        ),
      );
    read();
    const ro = new ResizeObserver(read);
    [el, a, b].forEach((n) => n && ro.observe(n));
    return () => ro.disconnect();
  }, [corner, bend, round, inner]);

  return { box, top, end, d };
}

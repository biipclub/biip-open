import { useMotionValueEvent, useSpring } from "motion/react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";

export interface Notch {
  width: number;
  depth: number;
  radius: number;
  center: number;
}

const ISLAND_RADIUS = 18;
const GAP = 8;

export function useIslandNotch(deps: unknown[]) {
  const [notch, setNotch] = useState<Notch>({ width: 220, depth: 18, radius: ISLAND_RADIUS + GAP, center: 0 });
  const dome = useRef<HTMLDivElement>(null);
  const island = useRef<HTMLDivElement>(null);
  const fit = useCallback((size?: { width: number; height: number }) => {
    const i = island.current?.getBoundingClientRect();
    const d = dome.current?.parentElement?.getBoundingClientRect();
    if (!i || !d) return;
    const { width, height } = size ?? i;
    setNotch({
      width: width + GAP * 2,
      depth: Math.max(GAP, i.top + height - d.top + GAP),
      radius: ISLAND_RADIUS + GAP,
      center: i.left + i.width / 2 - d.left,
    });
  }, []);
  useLayoutEffect(() => {
    fit();
    const again = () => fit();
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [fit, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { notch, dome, island, fit };
}

const K = 0.5523;
const FILLET = 8;
const STROKE = 2;

function side(x1: number, d: number, R: number) {
  const cx = x1 + R;
  const cy = d - R;
  const f = FILLET;
  if (cy >= f) return { start: x1 - f, join: { x: x1, y: f }, wall: cy, cx, cy };
  const fx = cx - Math.sqrt(Math.max(0, (R + f) ** 2 - (f - cy) ** 2));
  const k = R / (R + f);
  return { start: fx, join: { x: cx + (fx - cx) * k, y: cy + (f - cy) * k }, wall: null, cx, cy };
}

function shapes(w: number, h: number, notch: Notch, c: number) {
  const d = Math.max(1, notch.depth);
  const mid = notch.center || w / 2;
  const half = Math.min(notch.width / 2, mid - c - FILLET * 2, w - mid - c - FILLET * 2);
  const R = Math.min(notch.radius, half, d + 40);
  const f = FILLET;
  const x2 = mid + half;
  const L = side(mid - half, d, R);
  const mirror = (x: number) => 2 * mid - x;
  // Sem ilha encostada (largura 0): topo reto, sem o recorte.
  const flat = notch.width <= 0;
  const cut = flat
    ? []
    : [
        `L ${L.start} 0`,
        `A ${f} ${f} 0 0 1 ${L.join.x} ${L.join.y}`,
        ...(L.wall !== null ? [`L ${mid - half} ${L.wall}`] : []),
        `A ${R} ${R} 0 0 0 ${L.cx} ${d}`,
        `L ${mirror(L.cx)} ${d}`,
        ...(L.wall !== null
          ? [`A ${R} ${R} 0 0 0 ${x2} ${L.wall}`, `L ${x2} ${L.join.y}`]
          : [`A ${R} ${R} 0 0 0 ${mirror(L.join.x)} ${L.join.y}`]),
        `A ${f} ${f} 0 0 1 ${mirror(L.start)} 0`,
      ];
  const edge = [
    `M 0 ${c}`,
    `C 0 ${c * (1 - K)} ${c * (1 - K)} 0 ${c} 0`,
    ...cut,
    `L ${w - c} 0`,
    `C ${w - c + c * K} 0 ${w} ${c * (1 - K)} ${w} ${c}`,
    `L ${w} ${h - c}`,
    `C ${w} ${h - c + c * K} ${w - c + c * K} ${h} ${w - c} ${h}`,
    `L ${c} ${h}`,
    `C ${c * (1 - K)} ${h} 0 ${h - c + c * K} 0 ${h - c}`,
    "Z",
  ].join(" ");
  return { edge, notch: flat ? "" : `M ${L.start} 0 ${cut.slice(1).join(" ")} Z` };
}

interface Props {
  notch: Notch;
  corner: number;
  className?: string;
  children: React.ReactNode;
}

export const Dome = forwardRef<HTMLDivElement, Props>(function Dome({ notch, corner, className = "", children }, ref) {
  const frame = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const edge = useRef<SVGPathElement>(null);
  const fill = useRef<SVGPathElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const width = useSpring(notch.width, { stiffness: 380, damping: 32 });
  const depth = useSpring(notch.depth, { stiffness: 380, damping: 32 });
  useImperativeHandle(ref, () => scroller.current!);

  useEffect(() => {
    width.set(notch.width);
    depth.set(notch.depth);
  }, [notch.width, notch.depth, width, depth]);

  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    setBox({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const paint = () => {
    if (!box.w) return;
    const shape = { width: width.get(), depth: depth.get(), radius: notch.radius, center: notch.center };
    const s = shapes(box.w, box.h, shape, corner);
    const line = shapes(box.w - STROKE, box.h - STROKE, { ...shape, center: shape.center - STROKE / 2 }, corner - STROKE / 2);
    edge.current?.setAttribute("d", line.edge);
    fill.current?.setAttribute("d", s.notch);
  };
  useLayoutEffect(paint);
  useMotionValueEvent(width, "change", paint);
  useMotionValueEvent(depth, "change", paint);

  return (
    <div ref={frame} className={`relative min-h-0 overflow-hidden bg-canvas ${className}`} style={{ borderRadius: corner }}>
      <div ref={scroller} className="relative h-full overflow-x-hidden overflow-y-auto overscroll-contain">
        {children}
      </div>
      <svg className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible" aria-hidden="true">
        <path ref={fill} className="fill-chrome" />
        <path
          ref={edge}
          fill="none"
          stroke="var(--line-strong)"
          strokeWidth={STROKE}
          opacity={0.6}
          transform={`translate(${STROKE / 2} ${STROKE / 2})`}
        />
      </svg>
    </div>
  );
});

import { animate, useMotionValue, useMotionValueEvent, type MotionValue } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef } from "react";

const RADIUS = 18;
const FILLET = 16;
const LEAD = { type: "spring", stiffness: 560, damping: 40 } as const;
const TRAIL = { type: "spring", stiffness: 240, damping: 28 } as const;

function shape(x: number, l: number, a: number, b: number) {
  const w = x - l;
  if (w < 1 || b - a < 1) return { body: "", rim: "" };
  const r = Math.min(RADIUS, w / 2, (b - a) / 2);
  const f = Math.min(FILLET, w / 2);
  const rim = [
    `M ${x} ${a - f}`,
    `A ${f} ${f} 0 0 1 ${x - f} ${a}`,
    `L ${l + r} ${a}`,
    `A ${r} ${r} 0 0 0 ${l} ${a + r}`,
    `L ${l} ${b - r}`,
    `A ${r} ${r} 0 0 0 ${l + r} ${b}`,
    `L ${x - f} ${b}`,
    `A ${f} ${f} 0 0 1 ${x} ${b + f}`,
  ].join(" ");
  return { body: `M ${x + 2} ${a - f} L ${rim.slice(2)} L ${x + 2} ${b + f} Z`, rim };
}

export function Bulge({ panel, route, expanded }: { panel: React.RefObject<HTMLElement | null>; route: string; expanded: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const body = useRef<SVGPathElement>(null);
  const mask = useRef<SVGPathElement>(null);
  const rim = useRef<SVGPathElement>(null);
  const placed = useRef(false);
  const clip = `bulge${useId().replace(/:/g, "")}`;
  const edge = useMotionValue(0);
  const left = useMotionValue(0);
  const top = useMotionValue(0);
  const bottom = useMotionValue(0);

  const paint = () => {
    const s = shape(edge.get(), left.get(), top.get(), bottom.get());
    body.current?.setAttribute("d", s.body);
    mask.current?.setAttribute("d", s.body);
    rim.current?.setAttribute("d", s.rim);
  };
  useMotionValueEvent(edge, "change", paint);
  useMotionValueEvent(left, "change", paint);
  useMotionValueEvent(top, "change", paint);
  useMotionValueEvent(bottom, "change", paint);

  const measure = (glide: boolean) => {
    const host = svg.current?.parentElement;
    const dome = panel.current;
    if (!host || !dome) return;
    const o = host.getBoundingClientRect();
    const x = dome.getBoundingClientRect().left - o.left;
    const item = host.querySelector('#desktop-navigation [data-place][aria-current="page"]')?.getBoundingClientRect();
    const move = (v: MotionValue<number>, to: number, lead: boolean) => (glide ? animate(v, to, lead ? LEAD : TRAIL) : v.jump(to));
    edge.jump(x);
    if (!item) return move(left, x, false);
    const a = item.top - o.top;
    const b = item.bottom - o.top;
    if (left.get() >= x - 1) {
      top.jump(a);
      bottom.jump(b);
      left.jump(x);
    }
    const down = a > top.get();
    move(top, a, !down);
    move(bottom, b, down);
    move(left, item.left - o.left, true);
  };

  useLayoutEffect(() => {
    measure(placed.current);
    placed.current = true;
    paint();
  }, [route]);

  useEffect(() => {
    const host = svg.current?.parentElement;
    const nav = host?.querySelector("#desktop-navigation");
    if (!host || !nav || !panel.current) return;
    const ro = new ResizeObserver(() => measure(false));
    for (const el of [host, nav, panel.current]) ro.observe(el);
    return () => ro.disconnect();
  }, [panel, expanded]);

  return (
    <svg ref={svg} className="pointer-events-none absolute inset-0 z-20 size-full overflow-visible" aria-hidden="true">
      <defs>
        <clipPath id={clip}>
          <path ref={mask} />
        </clipPath>
      </defs>
      <path ref={body} className="fill-canvas" />
      <path ref={rim} fill="none" stroke="var(--line-strong)" strokeWidth={2} opacity={0.6} clipPath={`url(#${clip})`} />
    </svg>
  );
}

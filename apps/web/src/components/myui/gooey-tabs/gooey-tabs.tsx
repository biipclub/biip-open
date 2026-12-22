import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";

export interface GooeyTab {
  title: ReactNode;
  label?: string;
  content: ReactNode;
}

export interface GooeyTabsProps {
  tabs: GooeyTab[];
  value?: number;
  defaultValue?: number;
  onChange?: (index: number) => void;
  surface?: string;
  line?: string;
  tabHeight?: number;
  padding?: string;
  className?: string;
  style?: CSSProperties;
}

const CORNER = 22;
const TOP = 16;
const FILLET = 16;
const LEAD = { type: "spring", stiffness: 520, damping: 38 } as const;
const TRAIL = { type: "spring", stiffness: 210, damping: 26 } as const;

function outline(width: number, height: number, tab: number, a: number, b: number) {
  if (width < 1 || height <= tab) return "";
  const left = Math.max(0, a);
  const right = Math.max(0, width - b);
  const fl = Math.min(FILLET, left / 2);
  const fr = Math.min(FILLET, right / 2);
  const cl = Math.min(CORNER, left - fl);
  const cr = Math.min(CORNER, right - fr);
  const top = Math.min(TOP, (b - a) / 2);
  const base = Math.min(CORNER, (height - tab) / 2);
  return [
    `M 0 ${tab + cl}`,
    `A ${cl} ${cl} 0 0 1 ${cl} ${tab}`,
    `L ${a - fl} ${tab}`,
    `A ${fl} ${fl} 0 0 0 ${a} ${tab - fl}`,
    `L ${a} ${top}`,
    `A ${top} ${top} 0 0 1 ${a + top} 0`,
    `L ${b - top} 0`,
    `A ${top} ${top} 0 0 1 ${b} ${top}`,
    `L ${b} ${tab - fr}`,
    `A ${fr} ${fr} 0 0 0 ${b + fr} ${tab}`,
    `L ${width - cr} ${tab}`,
    `A ${cr} ${cr} 0 0 1 ${width} ${tab + cr}`,
    `L ${width} ${height - base}`,
    `A ${base} ${base} 0 0 1 ${width - base} ${height}`,
    `L ${base} ${height}`,
    `A ${base} ${base} 0 0 1 0 ${height - base}`,
    "Z",
  ].join(" ");
}

export function GooeyTabs({
  tabs,
  value,
  defaultValue = 0,
  onChange,
  surface = "#efefef",
  line = "transparent",
  tabHeight = 44,
  padding = "20px 28px",
  className = "",
  style,
}: GooeyTabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const active = value ?? inner;
  const id = `gooey-${useId().replace(/:/g, "")}`;
  const host = useRef<HTMLDivElement>(null);
  const shape = useRef<SVGPathElement>(null);
  const size = useRef({ width: 0, height: 0 });
  const placed = useRef(false);
  const still = useReducedMotion();
  const a = useMotionValue(0);
  const b = useMotionValue(0);

  const paint = () => shape.current?.setAttribute("d", outline(size.current.width, size.current.height, tabHeight, a.get(), b.get()));
  useMotionValueEvent(a, "change", paint);
  useMotionValueEvent(b, "change", paint);

  const place = (glide: boolean) => {
    const slot = size.current.width / Math.max(1, tabs.length);
    const from = active * slot;
    const to = from + slot;
    if (!glide || still) {
      a.jump(from);
      b.jump(to);
      return paint();
    }
    const right = from > a.get();
    animate(a, from, right ? TRAIL : LEAD);
    animate(b, to, right ? LEAD : TRAIL);
  };

  useLayoutEffect(() => {
    place(placed.current);
    placed.current = true;
  }, [active, tabs.length]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const resized = width !== size.current.width;
      size.current = { width, height };
      if (resized) place(false);
      else paint();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabs.length, active]);

  const pick = (i: number) => {
    if (value === undefined) setInner(i);
    onChange?.(i);
  };

  return (
    <div ref={host} className={className} style={{ position: "relative", width: "100%", ...style }}>
      <svg aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
        <path ref={shape} fill={surface} stroke={line} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </svg>

      <div role="tablist" style={{ position: "relative", display: "flex", width: "100%" }}>
        {tabs.map((t, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            aria-selected={active === i}
            aria-controls={`${id}-panel`}
            aria-label={t.label}
            onClick={() => pick(i)}
            style={{
              flex: 1,
              minWidth: 0,
              height: tabHeight,
              padding: 0,
              border: 0,
              background: "none",
              color: "inherit",
              font: "inherit",
              cursor: "pointer",
              opacity: active === i ? 1 : 0.55,
              transition: "opacity .25s",
            }}
          >
            {t.title}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-tab-${active}`}
        style={{ position: "relative", padding, overflow: "hidden" }}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            {tabs[active]?.content}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

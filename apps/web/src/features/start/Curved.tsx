import { useLayoutEffect, useRef } from "react";

/** O quanto o texto cede no meio, em pixels da arte: perto do caimento do pano em `Banner`. */
const SAG = 6;

/** Texto que acompanha a curva do pano: cada letra sobe conforme se afasta do meio dele. */
export function Curved({ text, tilt = false }: { text: string; tilt?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const line = ref.current!;
    const cloth = line.offsetParent as HTMLElement;
    const fit = () => {
      const depth = SAG * parseFloat(getComputedStyle(cloth).getPropertyValue("--px") || "4");
      const half = cloth.offsetWidth / 2;
      for (const letter of line.querySelectorAll<HTMLElement>("[data-letter]")) {
        const u = (line.offsetLeft + letter.offsetLeft + letter.offsetWidth / 2) / half - 1;
        const turn = tilt ? ` rotate(${Math.atan((-2 * depth * u) / half).toFixed(4)}rad)` : "";
        letter.style.transform = `translateY(${(depth * (0.2 - u * u)).toFixed(1)}px)${turn}`;
      }
    };
    const watch = new ResizeObserver(fit);
    watch.observe(line);
    watch.observe(cloth);
    return () => watch.disconnect();
  }, [text, tilt]);

  return (
    <span ref={ref} className="relative block">
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {text.split(" ").map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className="inline-block whitespace-nowrap">
              {[...word].map((letter, k) => (
                <span key={k} data-letter className="inline-block">
                  {letter}
                </span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

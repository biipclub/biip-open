/** A marca: o castelinho em 10 por 10 pixels, na cor do texto. O favicon.svg usa o mesmo desenho. */
const ART =
  "M0 0h2v1h-2zM4 0h2v1h-2zM8 0h2v1h-2zM0 1h2v1h-2zM4 1h2v1h-2zM8 1h2v1h-2zM0 2h10v1h-10zM1 3h8v1h-8zM1 4h2v1h-2zM4 4h2v1h-2zM7 4h2v1h-2zM1 5h2v1h-2zM4 5h2v1h-2zM7 5h2v1h-2zM1 6h8v1h-8zM1 7h3v1h-3zM6 7h3v1h-3zM1 8h8v1h-8zM1 9h2v1h-2zM7 9h2v1h-2z";

export function Castle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" shapeRendering="crispEdges" fill="currentColor" aria-hidden className={className}>
      <path d={ART} />
    </svg>
  );
}

/** A logo do WhatsApp em pixels: contorno, borda branca, balão verde e o telefone. */
const ART = [
  ".........oooooooo.........",
  ".......oowwwwwwwwoo.......",
  "......owwwwwwwwwwwwo......",
  ".....owwwwggggggwwwwo.....",
  "....owwwggggggggggwwwo....",
  "...owwwggggggggggggwwwo...",
  "..owwwggwwwgggggggggwwwo..",
  "..owwggwwwwwggggggggGwwo..",
  ".owwgggwwwwwgggggggggGwwo.",
  ".owwgggwwwwwgggggggggGwwo.",
  ".owwgggwwwwwgggggggggGwwo.",
  "owwwgggwwwwggggggggggGwwwo",
  "owwwggggwwwwgggggggggGwwwo",
  "owwwggggwwwwwggggggggGwwwo",
  ".owwgggggwwwwwggwwgggGwwo.",
  ".owwggggggwwwwwwwwwwGGwwo.",
  ".owwgggggggwwwwwwwwwGGwwo.",
  "..owwgggggggwwwwwwwwGwwo..",
  ".owwwgggggggggwwwwwGwwwo..",
  ".owwggggggggggggGGGwwwo...",
  ".owwgggggGggggGGGGwwwo....",
  "owwggggwwwGGGGGGwwwwo.....",
  "owwwwwwwwwwwwwwwwwwo......",
  "owwwwwwwowwwwwwwwoo.......",
  "owwwoooo.oooooooo.........",
  ".ooo......................",
];
const COLOR: Record<string, string> = { o: "#3b1a12", w: "#ffffff", g: "#25d366", G: "#1da851" };

export function WhatsAppMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" shapeRendering="crispEdges" aria-hidden className={className}>
      {ART.flatMap((row, y) =>
        [...row].map((dot, x) => COLOR[dot] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLOR[dot]} />),
      )}
    </svg>
  );
}

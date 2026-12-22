export function LevelBars({
  level,
  bars = 24,
  className = "",
  onDark = false,
}: {
  level: number;
  bars?: number;
  className?: string;
  onDark?: boolean;
}) {
  return (
    <div className={`flex items-center gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        const on = i / bars < level * 1.4;
        return (
          <i
            key={i}
            className={`h-full flex-1 rounded-full transition-colors duration-75 ${on ? "bg-signal-live" : onDark ? "bg-white/20" : "bg-fill"}`}
          />
        );
      })}
    </div>
  );
}

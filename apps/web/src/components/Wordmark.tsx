import { LOGO } from "./clay";

export function Wordmark({
  className = "",
  compact = false,
  collapse = false,
}: {
  className?: string;
  compact?: boolean;
  collapse?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img
        src={LOGO}
        alt=""
        draggable={false}
        className="size-7 object-contain transition-transform duration-500 ease-out-quint group-hover:scale-110 group-hover:-rotate-8"
      />
      {!compact && (
        <span className={`display text-[16px] leading-none font-semibold ${collapse ? "max-sm:hidden" : ""}`}>
          biip <span className="font-normal opacity-55">club</span>
        </span>
      )}
    </span>
  );
}

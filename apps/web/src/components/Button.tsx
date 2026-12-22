import type { Icon as Glyph } from "@phosphor-icons/react";
import { forwardRef } from "react";

type Tone = "primary" | "secondary" | "plain" | "danger" | "chrome" | "inverse";
type Size = "sm" | "md" | "lg";

const TONE: Record<Tone, string> = {
  primary: "border border-[#a67c00] bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-btn-line bg-btn text-text hover:bg-btn-hover",
  plain: "text-text hover:bg-fill",
  danger: "bg-signal-stop text-white ",
  chrome: "bg-chrome-fill text-chrome-text hover:bg-chrome-hover",
  inverse: "bg-text text-canvas hover:opacity-90",
};

const SIZE: Record<Size, string> = {
  sm: "h-7 gap-1.5 px-2.5 text-[12px] pointer-coarse:h-9",
  md: "h-8 gap-2 px-3 text-[13px] pointer-coarse:h-10",
  lg: "h-9 gap-2 px-4 text-[13px] pointer-coarse:h-11",
};

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: Tone;
  size?: Size;
  icon?: Glyph;
  wide?: boolean;
  busy?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { tone = "secondary", size = "md", icon: Icon, wide, busy, className = "", children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || busy}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-medium whitespace-nowrap select-none press disabled:opacity-45 ${TONE[tone]} ${SIZE[size]} ${wide ? "w-full" : ""} ${className}`}
      {...rest}
    >
      {busy ? <span className="loading size-4 loading-spinner" /> : Icon && <Icon weight="bold" className="size-[1.1em] shrink-0" />}
      {children}
    </button>
  );
});

const ROUND: Record<Size, string> = { sm: "size-8", md: "size-10", lg: "size-12" };

type RoundProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: Glyph;
  label: string;
  tone?: Tone;
  size?: Size;
  on?: boolean;
};

export const RoundButton = forwardRef<HTMLButtonElement, RoundProps>(function RoundButton(
  { icon: Icon, label, tone = "plain", size = "md", on, className = "", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      aria-pressed={on}
      className={`grid shrink-0 place-items-center rounded-full press ${TONE[tone]} ${ROUND[size]} ${className}`}
      {...rest}
    >
      <Icon weight="bold" className={size === "sm" ? "size-4" : "size-[18px]"} />
    </button>
  );
});

import type { Icon as Glyph } from "@phosphor-icons/react";
import { forwardRef } from "react";

type Tone = "primary" | "secondary" | "plain" | "danger" | "chrome" | "inverse";
type Size = "sm" | "md" | "lg";

const TONE: Record<Tone, string> = {
  primary: "skin skin-press skin-main",
  secondary: "skin skin-press skin-plain",
  plain: "text-text hover:bg-fill",
  danger: "skin skin-press skin-danger",
  chrome: "skin skin-press skin-plain",
  inverse: "skin skin-press skin-gold",
};

const SIZE: Record<Size, string> = {
  sm: "h-8 gap-1.5 px-3.5 text-[18px]",
  md: "h-10 gap-2 px-4.5 text-[20px]",
  lg: "h-12 gap-2 px-6 text-[24px]",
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
      className={`pix inline-flex shrink-0 cursor-pointer items-center justify-center leading-none whitespace-nowrap select-none disabled:opacity-45 ${TONE[tone]} ${SIZE[size]} ${wide ? "w-full" : ""} ${className}`}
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
      className={`grid shrink-0 cursor-pointer place-items-center ${TONE[tone]} ${ROUND[size]} ${className}`}
      {...rest}
    >
      <Icon weight="bold" className={size === "sm" ? "size-4" : "size-[18px]"} />
    </button>
  );
});

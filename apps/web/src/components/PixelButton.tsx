import type { Icon as Glyph } from "@phosphor-icons/react";
import type { ButtonHTMLAttributes } from "react";
import { CREAM, INK, PIXEL_EDGE, pixelEdge } from "../features/start/pixel";

const TONE = {
  cream: { background: CREAM, color: INK },
  wine: { background: "#8e2436", color: CREAM },
  gold: { background: "#f0b445", color: INK },
};

const SIZE = {
  sm: "h-9 gap-1.5 px-3 text-[14px]",
  md: "h-11 gap-2 px-4 text-[15px]",
  lg: "h-14 gap-3 px-8 text-[18px] sm:h-16 sm:text-[20px]",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof TONE;
  size?: keyof typeof SIZE;
  icon?: Glyph;
  /** Abre em outra aba. */
  href?: string;
};

/** Botão no traço do coliseu. */
export function PixelButton({ tone = "cream", size = "md", icon: Icon, href, className = "", children, ...rest }: Props) {
  const look = {
    className: `flex shrink-0 press cursor-pointer items-center justify-center font-bold whitespace-nowrap transition-transform not-disabled:hover:-translate-y-0.5 not-disabled:active:translate-y-0.5 disabled:cursor-default disabled:opacity-60 ${SIZE[size]} ${className}`,
    style: { ...TONE[tone], boxShadow: size === "sm" ? pixelEdge(INK, 3) : PIXEL_EDGE },
  };
  const inner = (
    <>
      {Icon && <Icon weight="fill" className="size-[1.15em] shrink-0" />}
      {children}
    </>
  );
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" {...look}>
        {inner}
      </a>
    );
  return (
    <button type="button" {...look} {...rest}>
      {inner}
    </button>
  );
}

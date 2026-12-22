import type { Icon as Glyph } from "@phosphor-icons/react";
import type { ButtonHTMLAttributes } from "react";
import { Art } from "./Art";
import type { ArtName } from "./pixelArt";

const TONE = {
  cream: "skin-plain",
  wine: "skin-main",
  gold: "skin-gold",
};

const SIZE = {
  sm: "h-9 gap-1.5 px-4 text-[20px]",
  md: "h-11 gap-2 px-4 text-[22px]",
  lg: "h-14 gap-3 px-8 text-[26px] sm:h-16 sm:text-[28px]",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof TONE;
  size?: keyof typeof SIZE;
  icon?: Glyph;
  art?: ArtName;
  href?: string;
};

export function PixelButton({ tone = "cream", size = "md", icon: Icon, art, href, className = "", children, ...rest }: Props) {
  const look = {
    className: `skin skin-press flex shrink-0 cursor-pointer items-center justify-center pix leading-none whitespace-nowrap disabled:cursor-default disabled:opacity-60 ${TONE[tone]} ${SIZE[size]} ${className}`,
  };
  const inner = (
    <>
      {art && <Art name={art} className="-ml-1" />}
      {Icon && <Icon weight="fill" className="size-[18px] shrink-0" />}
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

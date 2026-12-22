import type { Icon as Glyph } from "@phosphor-icons/react";
import type { ButtonHTMLAttributes } from "react";

/** `cream` é o botão cinza comum; os outros dois são a ação principal. */
const TONE = {
  cream: "border-btn-line bg-btn text-text not-disabled:hover:bg-btn-hover",
  wine: "border-[#a67c00] bg-accent text-black not-disabled:hover:bg-accent-hover",
  gold: "border-[#a67c00] bg-accent text-black not-disabled:hover:bg-accent-hover",
};

const SIZE = { sm: "min-h-7 px-2.5 py-1 text-[12px]", md: "min-h-8 px-3 py-1 text-[13px]", lg: "min-h-9 px-4 py-1.5 text-[14px]" };

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: keyof typeof TONE;
  size?: keyof typeof SIZE;
  /** Só aparece quando o botão não tem texto. */
  icon?: Glyph;
  /** Abre em outra aba. */
  href?: string;
};

/** Botão simples, com cara de formulário. */
export function PixelButton({ tone = "cream", size = "md", icon: Icon, href, className = "", children, ...rest }: Props) {
  const look = `inline-flex shrink-0 items-center justify-center gap-1.5 border whitespace-nowrap disabled:opacity-55 pointer-coarse:min-h-10 ${TONE[tone]} ${SIZE[size]} ${className}`;
  const inner = children ?? (Icon && <Icon weight="bold" className="size-4" />);
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" aria-label={rest["aria-label"]} className={look}>
        {inner}
      </a>
    );
  return (
    <button type="button" className={look} {...rest}>
      {inner}
    </button>
  );
}

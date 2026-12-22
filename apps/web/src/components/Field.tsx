import { forwardRef } from "react";

const BOX =
  "w-full border border-btn-line bg-well px-2 text-[13px] text-text outline-none placeholder:text-mute focus:outline-2 focus:outline-focus max-sm:text-[16px]";

export function Label({ children, hint, htmlFor }: { children: React.ReactNode; hint?: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="flex items-baseline justify-between gap-3 text-[13px] font-medium text-text">
      {children}
      {hint && <span className="text-[12px] font-normal text-mute">{hint}</span>}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & { big?: boolean }>(function Input(
  { className = "", big, ...rest },
  ref,
) {
  return <input ref={ref} className={`${BOX} ${big ? "h-9" : "h-8 pointer-coarse:h-10"} ${className}`} {...rest} />;
});

export const TextArea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea(
  { className = "", ...rest },
  ref,
) {
  return <textarea ref={ref} className={`${BOX} resize-y py-1.5 leading-normal ${className}`} {...rest} />;
});

const CHEVRON = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%238e8e93' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3C/svg%3E")`;

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className = "", children, style, ...rest },
  ref,
) {
  return (
    <select
      ref={ref}
      style={{ backgroundImage: CHEVRON, backgroundPosition: "right 8px center", backgroundRepeat: "no-repeat", ...style }}
      className={`${BOX} h-8 appearance-none pr-8 pointer-coarse:h-10 ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
});

export function Kbd({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={`inline-grid h-5 min-w-5 place-items-center rounded-[6px] border border-line-strong bg-fill px-1.5 font-sans text-[11px] font-medium text-mute ${className}`}
    >
      {children}
    </kbd>
  );
}

export const MOD = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform) ? "⌘" : "Ctrl";

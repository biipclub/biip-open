import { CaretDown } from "@phosphor-icons/react";
import { forwardRef } from "react";

const BOX =
  "skin skin-field w-full bg-transparent px-4 text-[15px] outline-none placeholder:text-current/45 focus:brightness-110 [&>option]:bg-canvas [&>option]:text-text";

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
  return <input ref={ref} className={`${BOX} ${big ? "h-14" : "h-11"} ${className}`} {...rest} />;
});

export const TextArea = forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(function TextArea(
  { className = "", ...rest },
  ref,
) {
  return <textarea ref={ref} className={`${BOX} resize-none py-3 leading-relaxed ${className}`} {...rest} />;
});

export const Select = forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className = "", children, ...rest },
  ref,
) {
  return (
    <span className="relative block w-full">
      <select ref={ref} className={`${BOX} h-11 cursor-pointer appearance-none pr-10 ${className}`} {...rest}>
        {children}
      </select>
      <CaretDown weight="bold" className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-[var(--field-ink)]" />
    </span>
  );
});

export function Kbd({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={`inline-grid h-5 min-w-5 place-items-center rounded-[6px] bg-fill px-1.5 font-sans text-[11px] font-medium text-mute shadow-[inset_0_-1px_0_var(--line-strong)] ${className}`}
    >
      {children}
    </kbd>
  );
}

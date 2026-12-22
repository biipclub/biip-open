import { useState, type Ref } from "react";

const SIZE = 6;

export function CodeInput({
  ref,
  value,
  onChange,
  disabled,
  wrong,
}: {
  ref: Ref<HTMLInputElement>;
  value: string;
  onChange: (v: string) => void;
  disabled: boolean;
  wrong: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <div className={`relative grid grid-cols-6 gap-3.5 ${disabled ? "opacity-60" : ""}`}>
      {Array.from({ length: SIZE }, (_, i) => {
        const here = focused && !disabled && i === Math.min(value.length, SIZE - 1);
        return (
          <span
            key={i}
            aria-hidden
            className="skin skin-field grid h-14 place-items-center text-[26px] leading-none font-bold tabular"
            style={{
              color: wrong ? "var(--panel-wrong)" : undefined,
              translate: here ? "0 -3px" : undefined,
              transition: "translate 140ms",
            }}
          >
            {value[i] ?? (here && <i className="h-6 w-[3px] animate-pulse" style={{ background: "var(--panel-accent)" }} />)}
          </span>
        );
      })}
      <input
        ref={ref}
        autoFocus
        readOnly={disabled}
        autoComplete="one-time-code"
        inputMode="numeric"
        aria-label="código de 6 números"
        aria-invalid={wrong}
        className="absolute inset-0 size-full cursor-text text-[16px] opacity-0"
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSelect={(e) => e.currentTarget.setSelectionRange(SIZE, SIZE)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, SIZE))}
      />
    </div>
  );
}

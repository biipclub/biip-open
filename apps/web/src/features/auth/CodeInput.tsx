import { useState, type Ref } from "react";
import { INK, pixelEdge } from "../start/pixel";

const SIZE = 6;

/** Seis quadradinhos por cima de um campo só: colar e o preenchimento automático do celular funcionam direto. */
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
    <div className={`relative grid grid-cols-6 gap-3 ${disabled ? "opacity-60" : ""}`}>
      {Array.from({ length: SIZE }, (_, i) => {
        const here = focused && !disabled && i === Math.min(value.length, SIZE - 1);
        return (
          <span
            key={i}
            aria-hidden
            className="grid h-14 place-items-center bg-[#fff4dc] text-[26px] leading-none font-bold tabular"
            style={{ boxShadow: pixelEdge(wrong ? "#b3262e" : here ? "#c98a1b" : INK, 3) }}
          >
            {value[i] ?? (here && <i className="h-6 w-[3px] animate-pulse" style={{ background: INK }} />)}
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

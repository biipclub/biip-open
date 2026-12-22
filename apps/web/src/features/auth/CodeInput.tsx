import type { Ref } from "react";
import { Input } from "../../components/Field";

const SIZE = 6;

/** O código de 6 números num campo só: colar e o preenchimento automático do celular funcionam direto. */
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
  return (
    <Input
      ref={ref}
      autoFocus
      readOnly={disabled}
      autoComplete="one-time-code"
      inputMode="numeric"
      aria-label="código de 6 números"
      aria-invalid={wrong}
      className={`font-mono tracking-[0.4em] ${disabled ? "opacity-60" : ""}`}
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, SIZE))}
    />
  );
}

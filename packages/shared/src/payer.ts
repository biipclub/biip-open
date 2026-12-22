/** Só os dígitos de um CPF/telefone digitado com máscara. */
export const digits = (v: string) => v.replace(/\D/g, "");

/** CPF válido pelos dígitos verificadores (rejeita 000.000.000-00 e afins). */
export function validCpf(v: string): boolean {
  const d = digits(v);
  if (d.length !== 11 || d === d[0].repeat(11)) return false;
  const check = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const r = (sum * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return check(9) === Number(d[9]) && check(10) === Number(d[10]);
}

/** Máscara 000.000.000-00 enquanto a pessoa digita. */
export function maskCpf(v: string): string {
  const d = digits(v).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d{1,2})$/, ".$1-$2");
}

export const validPhone = (v: string) => digits(v).length >= 10 && digits(v).length <= 13;

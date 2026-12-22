/** Email com cara de email. Nenhum trecho se sobrepõe a outro, então roda em tempo linear em qualquer entrada. */
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

export const isEmail = (v: string) => v.length <= 254 && EMAIL.test(v);

const space = (ch: string) => ch === " " || ch === "\n" || ch === "\t" || ch === "\r";

/** Corta em `n` caracteres sem deixar meia palavra no fim (sem regex: o texto pode ser de qualquer um). */
export function cutAtWord(s: string, n: number) {
  const cut = s.slice(0, n);
  let i = cut.length;
  while (i > 0 && !space(cut[i - 1])) i--;
  if (i === 0) return cut;
  while (i > 0 && space(cut[i - 1])) i--;
  return cut.slice(0, i);
}

const HOME = "https://biip.invalid";

/**
 * Caminho interno seguro pra mandar a pessoa depois do login. O parser de URL decide, não o texto:
 * `//golpe.com`, `/\golpe.com` e afins resolvem pra outro host e caem no fallback.
 */
export function safePath(v: unknown, fallback = "/") {
  if (typeof v !== "string" || !v.startsWith("/")) return fallback;
  try {
    const url = new URL(v, HOME);
    return url.origin === HOME ? `${url.pathname}${url.search}${url.hash}` : fallback;
  } catch {
    return fallback;
  }
}

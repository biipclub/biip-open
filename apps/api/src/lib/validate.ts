import { nope } from "./errors";

export const text = (v: unknown, max: number, field = "texto") => {
  if (typeof v !== "string") throw nope.bad(`${field} faltando`);
  return v.trim().slice(0, max);
};

export const maybe = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export const pick = <T extends string>(v: unknown, options: readonly T[], field = "opção"): T => {
  if (!options.includes(v as T)) throw nope.bad(`${field} inválida`);
  return v as T;
};

export const int = (v: unknown, min: number, max: number, field = "número") => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw nope.bad(`${field} fora do lugar`);
  return n;
};

export const tags = (v: unknown) =>
  Array.isArray(v)
    ? v
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim().toLowerCase().slice(0, 24))
        .filter(Boolean)
        .slice(0, 4)
    : [];

export const url = (v: unknown, field = "link") => {
  const raw = text(v, 500, field);
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const u = new URL(withScheme);
    if (!u.hostname.includes(".")) throw new Error();
    return u.toString();
  } catch {
    throw nope.bad(`esse ${field} não abre`);
  }
};

export const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);

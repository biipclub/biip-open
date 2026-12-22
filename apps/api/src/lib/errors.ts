import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export class Oops extends HTTPException {
  constructor(
    status: ContentfulStatusCode,
    public said: string,
  ) {
    super(status, { message: said });
  }
}

export const nope = {
  bad: (said = "isso não parece certo") => new Oops(400, said),
  who: (said = "entre de novo") => new Oops(401, said),
  forbidden: (said = "isso não é com você") => new Oops(403, said),
  gone: (said = "não achei") => new Oops(404, said),
  taken: (said = "já tem um com esse nome") => new Oops(409, said),
  slow: (said = "calma, espera um pouquinho") => new Oops(429, said),
};

export function bucket(env: { FILES?: R2Bucket }) {
  if (!env.FILES) throw new Oops(503, "os arquivos ainda não foram ligados aqui (falta ativar o R2)");
  return env.FILES;
}

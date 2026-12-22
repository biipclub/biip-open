import { safePath } from "@connect/shared";

export const ARENA = "/arena";

/** Pra onde ir depois de entrar: o link que a pessoa abriu ou a arena. */
export function afterLogin(wanted?: string) {
  const to = safePath(wanted, ARENA);
  return to === "/" || to.startsWith("/entrar") ? ARENA : to;
}

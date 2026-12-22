import { safePath } from "@connect/shared";

const HOME = "/";

/** Pra onde ir depois de entrar: o link que a pessoa abriu ou a call, na página inicial. */
export function afterLogin(wanted?: string) {
  const to = safePath(wanted, HOME);
  return to.startsWith("/entrar") ? HOME : to;
}

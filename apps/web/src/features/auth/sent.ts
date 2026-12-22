const KEY = "codigo-enviado";
const LIFE = 10 * 60_000;

/** O último código pedido. Fica guardado porque no celular a aba pode recarregar quando a pessoa vai no email buscar. */
export interface Sent {
  email: string;
  at: number;
}

export function lastSent(): Sent | null {
  try {
    const sent = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Sent | null;
    return sent && Date.now() - sent.at < LIFE ? sent : null;
  } catch {
    return null;
  }
}

export function keepSent(sent: Sent | null) {
  try {
    if (sent) sessionStorage.setItem(KEY, JSON.stringify(sent));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Sem armazenamento, recarregar a página só volta pro email.
  }
}

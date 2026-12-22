/** Mensagem que a pessoa escreveu assistindo de fora: fica guardada até ela entrar na call. */
const key = (roomId: string) => `biip:draft:${roomId}`;

export function takeDraft(roomId: string): string {
  try {
    const text = sessionStorage.getItem(key(roomId)) ?? "";
    sessionStorage.removeItem(key(roomId));
    return text;
  } catch {
    return "";
  }
}

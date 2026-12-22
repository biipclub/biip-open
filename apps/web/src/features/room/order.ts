import type { Peer } from "@connect/shared";

/** Quem falou nesse intervalo fica na frente; só desce depois disso calado (sem pisca-pisca no meio da conversa). */
export const SPOKE_RECENTLY = 20_000;

type Seat = Pick<Peer, "id" | "joinedAt" | "cam" | "sharing">;

/**
 * Ordem dos tiles, por nível: pinados pela moderação (na ordem dela), depois quem está compartilhando tela
 * ou falou há pouco, depois quem está com a câmera aberta, depois o resto. Dentro de cada nível cada um
 * mantém o lugar que já tinha (quem chega vai pro fim do nível), então duas pessoas conversando não ficam
 * trocando de posição — só sobe quem começou a falar e só desce quem ficou calado um tempo.
 */
export function arrange(prev: string[], peers: Seat[], pinned: string[], said: (id: string) => number, now = Date.now()): string[] {
  const present = new Set(peers.map((p) => p.id));
  const pins = pinned.filter((id) => present.has(id));
  const fixed = new Set(pins);
  const was = new Map(prev.map((id, i) => [id, i]));
  const level = (p: Seat) => (p.sharing || now - said(p.id) <= SPOKE_RECENTLY ? 0 : p.cam ? 1 : 2);
  const rest = peers
    .filter((p) => !fixed.has(p.id))
    .sort(
      (a, b) =>
        level(a) - level(b) ||
        (was.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (was.get(b.id) ?? Number.MAX_SAFE_INTEGER) ||
        a.joinedAt - b.joinedAt,
    )
    .map((p) => p.id);
  return [...pins, ...rest];
}

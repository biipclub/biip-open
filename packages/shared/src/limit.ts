/** Quantas reações (biipo na tela) cada pessoa manda numa janela: 3 a cada 5s. */
export const REACT_LIMIT = { max: 3, ms: 5_000 };
/** Emoji em mensagem do chat (põe/tira): 8 a cada 10s. */
export const CHAT_REACT_LIMIT = { max: 8, ms: 10_000 };

/** Janela deslizante por chave: guarda os últimos horários e diz se cabe mais um. */
export class Limiter {
  private hits = new Map<string, number[]>();

  constructor(private rule: { max: number; ms: number }) {}

  take(key: string, now: number): boolean {
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.rule.ms);
    if (recent.length >= this.rule.max) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    if (this.hits.size > 500) for (const [k, v] of this.hits) if (!v.some((t) => now - t < this.rule.ms)) this.hits.delete(k);
    return true;
  }
}

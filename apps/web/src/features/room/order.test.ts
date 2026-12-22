import { describe, expect, it } from "vitest";
import { arrange, SPOKE_RECENTLY } from "./order";

const seat = (i: number, extra: { cam?: boolean; sharing?: boolean } = {}) => ({
  id: `p${i}`,
  joinedAt: i,
  cam: false,
  sharing: false,
  ...extra,
});
const peers = (n: number) => Array.from({ length: n }, (_, i) => seat(i));
const NOW = 100_000;

describe("ordem dos tiles", () => {
  it("quem fala vai pra frente", () => {
    const order = arrange(["p0", "p1", "p2", "p3", "p4"], peers(5), [], (id) => (id === "p4" ? NOW - 500 : 0), NOW);
    expect(order).toEqual(["p4", "p0", "p1", "p2", "p3"]);
  });

  it("câmera aberta vem antes de quem está só com áudio, e quem fala vem antes de tudo", () => {
    const list = [seat(0), seat(1, { cam: true }), seat(2), seat(3, { cam: true }), seat(4)];
    const order = arrange([], list, [], (id) => (id === "p4" ? NOW : 0), NOW);
    expect(order).toEqual(["p4", "p1", "p3", "p0", "p2"]);
  });

  it("compartilhando tela fica na frente", () => {
    const list = [seat(0, { cam: true }), seat(1), seat(2, { sharing: true })];
    expect(arrange([], list, [], () => 0, NOW)).toEqual(["p2", "p0", "p1"]);
  });

  it("duas pessoas conversando não trocam de lugar entre si", () => {
    const spoke = new Map<string, number>();
    let order = arrange([], peers(5), [], () => 0, NOW);
    let first: string[] | null = null;
    for (let t = 0; t < 10; t++) {
      const at = NOW + t * 2000;
      spoke.set(t % 2 ? "p3" : "p1", at);
      order = arrange(order, peers(5), [], (id) => spoke.get(id) ?? 0, at);
      if (t >= 1) {
        first ??= order;
        expect(order).toEqual(first);
      }
    }
    expect(first!.slice(0, 2)).toEqual(["p1", "p3"]);
  });

  it("quem para de falar perde a prioridade só depois de um tempo calado (sem pular pro fim)", () => {
    const order = arrange([], peers(3), [], (id) => (id === "p2" ? NOW : 0), NOW);
    expect(order).toEqual(["p2", "p0", "p1"]);
    // p0 começa a falar: enquanto p2 ainda conta como "falou há pouco", p2 segue na frente
    const later = (t: number) => (id: string) => (id === "p2" ? NOW : id === "p0" ? t : 0);
    const soon = NOW + SPOKE_RECENTLY - 1;
    expect(arrange(order, peers(3), [], later(soon), soon)).toEqual(["p2", "p0", "p1"]);
    // passou o tempo: quem fala agora passa na frente, e p2 fica onde estava entre os calados
    const after = NOW + SPOKE_RECENTLY + 1;
    expect(arrange(order, peers(3), [], later(after), after)).toEqual(["p0", "p2", "p1"]);
  });

  it("pinados ficam na frente, na ordem da moderação, e quem sai some da lista", () => {
    const order = arrange(
      ["p0", "p1", "p2", "p3"],
      peers(4).filter((p) => p.id !== "p1"),
      ["p3", "p2"],
      (id) => (id === "p0" ? NOW : 0),
      NOW,
    );
    expect(order).toEqual(["p3", "p2", "p0"]);
  });

  it("quem entra vai pro fim do seu nível, sem mexer em quem já estava", () => {
    const order = arrange(["p2", "p0", "p1"], peers(4), [], () => 0, NOW);
    expect(order).toEqual(["p2", "p0", "p1", "p3"]);
  });
});

import { describe, expect, it } from "vitest";
import { BARE, readOutfit } from "./outfit";

describe("personagem", () => {
  it("aceita o que está no guarda-roupa e larga o resto", () => {
    expect(readOutfit(BARE)).toEqual(BARE);
    expect(readOutfit({ head: "louros", cape: null, outro: "x" })).toEqual({ head: "louros" });
  });
  it("larga peça que não existe ou está no lugar errado, sem perder as outras", () => {
    expect(readOutfit({ character: "leao", head: "parma", clothes: "toga", hand: "tridente" })).toEqual({ clothes: "toga" });
  });
  it("recusa o que não é um personagem", () => {
    for (const v of [[], "castelo", 3, null, undefined]) expect(readOutfit(v)).toBeNull();
  });
});

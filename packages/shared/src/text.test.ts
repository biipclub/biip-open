import { describe, expect, it } from "vitest";
import { cutAtWord, isEmail, safePath } from "./text";

describe("safePath", () => {
  it("mantém caminho interno", () => {
    expect(safePath("/sala/r_1?x=1#a")).toBe("/sala/r_1?x=1#a");
  });
  it("recusa tudo que sai do site", () => {
    for (const v of ["//golpe.com", "/\\golpe.com", "/\t/golpe.com", "https://golpe.com", "golpe.com", "\\\\golpe.com", "", null, 3])
      expect(safePath(v)).toBe("/");
  });
});

describe("isEmail", () => {
  it("aceita emails comuns e recusa o resto", () => {
    expect(isEmail("ana@exemplo.com.br")).toBe(true);
    expect(isEmail("ana.b+club@sub.exemplo.io")).toBe(true);
    for (const v of ["ana@", "@x.com", "ana@x", "ana @x.com", "ana@x..com", "a@b@c.com"]) expect(isEmail(v)).toBe(false);
  });
  it("roda rápido em entrada hostil", () => {
    const evil = `a@${"a.".repeat(100)}`;
    const t = performance.now();
    isEmail(evil);
    expect(performance.now() - t).toBeLessThan(50);
  });
});

describe("cutAtWord", () => {
  it("não deixa meia palavra", () => {
    expect(cutAtWord("o club de founders", 12)).toBe("o club de");
    expect(cutAtWord("semespaço", 4)).toBe("seme");
    expect(cutAtWord("curto", 10)).toBe("curto");
  });
});

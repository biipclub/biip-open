import { describe, expect, it } from "vitest";
import { maskCpf, validCpf } from "./payer";

describe("validCpf", () => {
  it("aceita CPF válido com ou sem máscara", () => {
    expect(validCpf("529.982.247-25")).toBe(true);
    expect(validCpf("52998224725")).toBe(true);
  });
  it("recusa dígito verificador errado, repetidos e tamanho errado", () => {
    expect(validCpf("529.982.247-24")).toBe(false);
    expect(validCpf("111.111.111-11")).toBe(false);
    expect(validCpf("5299822472")).toBe(false);
  });
});

describe("maskCpf", () => {
  it("formata enquanto digita", () => {
    expect(maskCpf("529")).toBe("529");
    expect(maskCpf("5299")).toBe("529.9");
    expect(maskCpf("5299822")).toBe("529.982.2");
    expect(maskCpf("52998224725")).toBe("529.982.247-25");
    expect(maskCpf("529.982.247-2599")).toBe("529.982.247-25");
  });
});

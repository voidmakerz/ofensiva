import { describe, expect, it } from "vitest";
import {
  caminhoSeguro,
  ehUuid,
  formatarCodigoConvite,
  normalizarCodigoConvite,
  normalizarCodigoLogin,
  normalizarEmail,
  validarNome,
} from "./validacao";

describe("normalizarEmail", () => {
  it("apara e põe em minúsculas", () => {
    expect(normalizarEmail("  Ana@Exemplo.COM ")).toBe("ana@exemplo.com");
  });
  it("rejeita e-mail inválido", () => {
    expect(normalizarEmail("ana@")).toBeNull();
  });
});

describe("normalizarCodigoLogin", () => {
  it("remove espaços", () => {
    expect(normalizarCodigoLogin("123 456")).toBe("123456");
  });
  it("aceita 8 dígitos", () => {
    expect(normalizarCodigoLogin("12345678")).toBe("12345678");
  });
  it("rejeita menos de 6 dígitos", () => {
    expect(normalizarCodigoLogin("12345")).toBeNull();
  });
  it("rejeita letras", () => {
    expect(normalizarCodigoLogin("12a456")).toBeNull();
  });
});

describe("normalizarCodigoConvite", () => {
  it("aceita minúsculas, espaços e hífen", () => {
    expect(normalizarCodigoConvite(" k7p-q2m ")).toBe("K7PQ2M");
  });
  it("rejeita tamanho errado", () => {
    expect(normalizarCodigoConvite("K7PQ2")).toBeNull();
  });
  it("rejeita caractere fora do alfabeto", () => {
    expect(normalizarCodigoConvite("K7PQ2I")).toBeNull();
  });
});

describe("formatarCodigoConvite", () => {
  it("separa em dois blocos", () => {
    expect(formatarCodigoConvite("K7PQ2M")).toBe("K7P-Q2M");
  });
});

describe("validarNome", () => {
  it("apara", () => {
    expect(validarNome("  Lucas ")).toBe("Lucas");
  });
  it("rejeita vazio", () => {
    expect(validarNome("")).toBeNull();
  });
  it("rejeita mais de 40 caracteres", () => {
    expect(validarNome("a".repeat(41))).toBeNull();
    expect(validarNome("a".repeat(40))).toBe("a".repeat(40));
  });
});

describe("caminhoSeguro", () => {
  it("mantém caminho interno", () => {
    expect(caminhoSeguro("/convite/K7PQ2M")).toBe("/convite/K7PQ2M");
  });
  it.each([
    "//mal.com",
    "https://mal.com",
    "/\\mal.com",
    null,
    undefined,
    "convite",
    "",
  ])("troca %j por /", (entrada) => {
    expect(caminhoSeguro(entrada)).toBe("/");
  });
});

describe("ehUuid", () => {
  it("aceita UUID", () => {
    expect(ehUuid("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
  });
  it.each([
    "",
    "abc",
    "123e4567-e89b-12d3-a456-42661417400",
    "x23e4567-e89b-12d3-a456-426614174000",
  ])("rejeita %j", (entrada) => {
    expect(ehUuid(entrada)).toBe(false);
  });
});

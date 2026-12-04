import { describe, expect, it } from "vitest";
import { estadoInicialEntrar } from "./entrar";

describe("estadoInicialEntrar", () => {
  it("começa no e-mail sem login pendente", () => {
    expect(estadoInicialEntrar(undefined)).toEqual({ etapa: "email", email: "", erro: null, aviso: null });
    expect(estadoInicialEntrar("")).toEqual({ etapa: "email", email: "", erro: null, aviso: null });
  });
  it("retoma a etapa do código com o e-mail pendente", () => {
    expect(estadoInicialEntrar("Ana@Exemplo.com")).toEqual({
      etapa: "codigo",
      email: "ana@exemplo.com",
      erro: null,
      aviso: null,
    });
  });
  it("ignora um cookie com valor que não é e-mail", () => {
    expect(estadoInicialEntrar("nao-e-email").etapa).toBe("email");
  });
});

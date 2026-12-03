import { describe, expect, it } from "vitest";
import { mensagemDeErro } from "./erros";

describe("mensagemDeErro", () => {
  it("traduz o código do banco", () => {
    expect(mensagemDeErro({ message: "ja_tem_grupo" })).toBe("Você já participa de um grupo.");
    expect(mensagemDeErro({ message: "transfira_admin" })).toBe(
      "Antes de sair, passe o cargo de admin para outra pessoa.",
    );
  });
  it("usa a mensagem padrão para erros desconhecidos", () => {
    expect(mensagemDeErro(new Error("qualquer"))).toBe("Algo deu errado. Tente de novo.");
    expect(mensagemDeErro(null)).toBe("Algo deu errado. Tente de novo.");
  });
});

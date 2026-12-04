import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { AuthApiError } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { mensagemDeErro } from "./erros";

const AGUARDE = "Aguarde um minuto antes de pedir outro código.";

describe("mensagemDeErro", () => {
  it("traduz o código do banco", () => {
    expect(mensagemDeErro({ message: "ja_tem_grupo" })).toBe("Você já participa de um grupo.");
    expect(mensagemDeErro({ message: "transfira_admin" })).toBe(
      "Antes de sair, passe o cargo de admin para outra pessoa.",
    );
  });
  it("traduz rotina_invalida", () => {
    expect(mensagemDeErro({ message: "rotina_invalida" })).toBe("Escolha de 2 a 6 dias de treino.");
  });
  it("traduz os códigos de check-in e reação", () => {
    expect(mensagemDeErro({ message: "ja_fez_checkin" })).toBe("Você já fez check-in hoje.");
    expect(mensagemDeErro({ message: "checkin_proprio" })).toBe("Você não pode reagir ao próprio check-in.");
  });
  it("todo código que o banco levanta tem mensagem", () => {
    const pasta = join(process.cwd(), "supabase", "migrations");
    const codigos = new Set<string>();
    for (const arquivo of readdirSync(pasta)) {
      for (const m of readFileSync(join(pasta, arquivo), "utf8").matchAll(/raise exception '([a-z_]+)'/g)) {
        codigos.add(m[1]);
      }
    }
    expect(codigos.size).toBeGreaterThan(20);
    const semMensagem = [...codigos].filter((c) => mensagemDeErro({ message: c }) === "Algo deu errado. Tente de novo.");
    expect(semMensagem).toEqual([]);
  });
  it("usa a mensagem padrão para erros desconhecidos", () => {
    expect(mensagemDeErro(new Error("qualquer"))).toBe("Algo deu errado. Tente de novo.");
    expect(mensagemDeErro(null)).toBe("Algo deu errado. Tente de novo.");
  });
  it("pede para aguardar quando o Supabase limita o envio (429)", () => {
    expect(
      mensagemDeErro(
        new AuthApiError("For security purposes, you can only request this after 59 seconds.", 429, "over_email_send_rate_limit"),
      ),
    ).toBe(AGUARDE);
    expect(mensagemDeErro(new AuthApiError("Request rate limit reached", 429, "over_request_rate_limit"))).toBe(
      AGUARDE,
    );
    expect(mensagemDeErro({ status: 429, message: "Too Many Requests" })).toBe(AGUARDE);
    expect(mensagemDeErro({ code: "over_email_send_rate_limit", message: "email rate limit exceeded" })).toBe(
      AGUARDE,
    );
  });
  it("não trata outros erros de autenticação como limite", () => {
    expect(mensagemDeErro(new AuthApiError("Token has expired or is invalid", 403, "otp_expired"))).toBe(
      "Algo deu errado. Tente de novo.",
    );
  });
});

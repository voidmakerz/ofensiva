import { describe, expect, it } from "vitest";
import { checkinConta, pistasVisiveis, podeValidar, situacaoDoCheckin } from "./validacao-foto";

describe("checkinConta", () => {
  const base = { anulado: false, suspeito: false, validacoes: 0, base: 3 };

  it("foto sem suspeita conta na hora", () => {
    expect(checkinConta(base)).toBe(true);
  });

  it("foto suspeita só conta depois de 1 validação", () => {
    expect(checkinConta({ ...base, suspeito: true })).toBe(false);
    expect(checkinConta({ ...base, suspeito: true, validacoes: 1 })).toBe(true);
  });

  it("quem treina sozinho no grupo não depende de validação", () => {
    expect(checkinConta({ ...base, suspeito: true, base: 0 })).toBe(true);
  });

  it("contestado não conta, mesmo validado", () => {
    expect(checkinConta({ ...base, anulado: true, validacoes: 2 })).toBe(false);
  });
});

describe("situacaoDoCheckin", () => {
  const criadoEm = "2026-12-10T12:00:00.000Z";
  const dentro = new Date("2026-12-11T12:00:00.000Z");
  const fora = new Date("2026-12-12T12:00:00.001Z");

  it("separa contestado, aguardando, não validado e valendo", () => {
    expect(situacaoDoCheckin({ anulado: true, conta: false, criadoEm, agora: dentro })).toBe("contestado");
    expect(situacaoDoCheckin({ anulado: false, conta: false, criadoEm, agora: dentro })).toBe("aguardando");
    expect(situacaoDoCheckin({ anulado: false, conta: false, criadoEm, agora: fora })).toBe("nao_validado");
    expect(situacaoDoCheckin({ anulado: false, conta: true, criadoEm, agora: fora })).toBe("vale");
  });
});

describe("podeValidar", () => {
  const criadoEm = "2026-01-05T12:00:00.000Z";
  const base = {
    meu: false,
    criadoEm,
    minhaEntrada: "2026-01-01T00:00:00.000Z",
    jaValidei: false,
    contestei: false,
    agora: new Date("2026-01-06T12:00:00.000Z"),
  };

  it("colega que já era do grupo valida nas primeiras 48h", () => {
    expect(podeValidar(base)).toBe(true);
  });

  it("não valida o próprio, nem duas vezes, nem o que contestou, nem depois do prazo", () => {
    expect(podeValidar({ ...base, meu: true })).toBe(false);
    expect(podeValidar({ ...base, jaValidei: true })).toBe(false);
    expect(podeValidar({ ...base, contestei: true })).toBe(false);
    expect(podeValidar({ ...base, agora: new Date("2026-01-07T12:00:00.001Z") })).toBe(false);
  });

  it("quem entrou depois do check-in ou não está no grupo não valida", () => {
    expect(podeValidar({ ...base, minhaEntrada: "2026-01-06T00:00:00.000Z" })).toBe(false);
    expect(podeValidar({ ...base, minhaEntrada: null })).toBe(false);
  });
});

describe("pistasVisiveis", () => {
  const vazio = { foto_origem: null, foto_data: null, foto_sem_dados: false, foto_marca_ia: false, data_local: "2026-12-11" };

  it("check-in antigo, de antes das pistas, não mostra nada", () => {
    expect(pistasVisiveis(vazio)).toEqual([]);
  });

  it("tirada na hora e foto de hoje são boas notícias", () => {
    expect(pistasVisiveis({ ...vazio, foto_origem: "camera" })).toEqual([{ tipo: "ok", texto: "Tirada na hora" }]);
    expect(pistasVisiveis({ ...vazio, foto_origem: "galeria", foto_data: "2026-12-11" })).toEqual([
      { tipo: "ok", texto: "Foto de hoje" },
    ]);
  });

  it("1 dia de diferença (treino à noite, fuso de viagem) não é outro dia", () => {
    expect(pistasVisiveis({ ...vazio, foto_origem: "galeria", foto_data: "2026-12-10" })).toEqual([]);
    expect(pistasVisiveis({ ...vazio, foto_origem: "galeria", foto_data: "2026-12-09" })).toEqual([
      { tipo: "alerta", texto: "Foto de outro dia (09/12)" },
    ]);
  });

  it("avisa sobre marca de IA, foto de outro dia e falta de dados da câmera", () => {
    expect(
      pistasVisiveis({ ...vazio, foto_origem: "galeria", foto_data: "2026-12-03", foto_marca_ia: true }),
    ).toEqual([
      { tipo: "alerta", texto: "Marca de imagem feita por IA" },
      { tipo: "alerta", texto: "Foto de outro dia (03/12)" },
    ]);
    expect(pistasVisiveis({ ...vazio, foto_origem: "galeria", foto_sem_dados: true })).toEqual([
      { tipo: "alerta", texto: "Foto sem dados da câmera" },
    ]);
  });
});

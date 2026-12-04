import { describe, expect, it } from "vitest";
import { DICAS_DESCANSO, COMEMORACOES, recomendacaoDoDia, treinoMinimo } from "./recomendacoes";
import { somarDias } from "./semana";

const base = {
  hoje: "2026-12-09",
  diaDeRotina: true,
  treinouHoje: false,
  metaCumprida: false,
  semanaPausada: false,
  modalidade: "boxe" as const,
};

describe("recomendacaoDoDia", () => {
  it("meta da semana cumprida vem primeiro: comemoração", () => {
    expect(recomendacaoDoDia({ ...base, metaCumprida: true }).tipo).toBe("comemoracao");
  });

  it("dia de rotina sem check-in: dia de treino com o treino mínimo da modalidade", () => {
    const r = recomendacaoDoDia(base);
    expect(r.tipo).toBe("treino");
    expect(r.titulo).toBe("Hoje é dia de treino");
    expect(r.texto).toContain(treinoMinimo("boxe"));
  });

  it("semana pausada: descanso ativo, mesmo em dia de rotina", () => {
    expect(recomendacaoDoDia({ ...base, semanaPausada: true }).tipo).toBe("descanso");
  });

  it("a comemoração não repete o aviso de meta cumprida no título", () => {
    expect(recomendacaoDoDia({ ...base, metaCumprida: true }).titulo).toBe("Hora de recuperar");
  });

  it("dia de rotina com check-in feito: descanso ativo", () => {
    expect(recomendacaoDoDia({ ...base, treinouHoje: true }).tipo).toBe("descanso");
  });

  it("dia fora da rotina: descanso ativo", () => {
    const r = recomendacaoDoDia({ ...base, diaDeRotina: false });
    expect(r.tipo).toBe("descanso");
    expect(DICAS_DESCANSO).toContain(r.texto);
  });

  it("as dicas mudam de um dia para o outro e se repetem no mesmo dia", () => {
    const fora = { ...base, diaDeRotina: false };
    const hoje = recomendacaoDoDia(fora).texto;
    expect(recomendacaoDoDia(fora).texto).toBe(hoje);
    expect(recomendacaoDoDia({ ...fora, hoje: somarDias(base.hoje, 1) }).texto).not.toBe(hoje);
    const comemora = { ...base, metaCumprida: true };
    expect(COMEMORACOES).toContain(recomendacaoDoDia(comemora).texto);
  });
});

describe("treinoMinimo", () => {
  it("tem texto para cada modalidade", () => {
    for (const m of ["musculacao", "boxe", "outra"] as const) expect(treinoMinimo(m).length).toBeGreaterThan(10);
  });
});

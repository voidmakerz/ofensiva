import { describe, expect, it } from "vitest";
import { falaDoJab, type EntradaFala } from "./mascote";
import type { EstadoOfensiva, ResultadoSemana, SemanaAtual } from "./regras/ofensiva";

// 2026-12-02 é uma quarta-feira (restam qua, qui, sex, sáb, dom = 5 dias).
const QUARTA = "2026-12-02";
const DOMINGO = "2026-12-06";
const SEGUNDA = "2026-11-30";

function semana(parcial: Partial<SemanaAtual> = {}): SemanaAtual {
  return { segunda: SEGUNDA, meta: 3, feitos: 1, cumprida: false, pausada: false, ...parcial };
}

function fechada(parcial: Partial<ResultadoSemana> = {}): ResultadoSemana & { provisoria: boolean } {
  return {
    segunda: "2026-11-23",
    meta: 3,
    feitos: 3,
    cumprida: true,
    pausada: false,
    ofensiva: 4,
    escudos: 1,
    usouEscudo: false,
    retorno: false,
    provisoria: false,
    ...parcial,
  };
}

function estado(parcial: Partial<EstadoOfensiva> = {}): EstadoOfensiva {
  return {
    ofensiva: 4,
    escudos: 1,
    contadorEscudo: 0,
    semanas: [],
    atual: semana(),
    ultimaFechada: fechada(),
    ...parcial,
  };
}

function entrada(parcial: Partial<EntradaFala> = {}): EntradaFala {
  return {
    nome: "Ana",
    hoje: QUARTA,
    treinouHoje: false,
    diaDeRotina: false,
    individual: estado(),
    ...parcial,
  };
}

describe("falaDoJab", () => {
  it("semana pausada: dorme", () => {
    const f = falaDoJab(entrada({ individual: estado({ atual: semana({ pausada: true }) }) }));
    expect(f.humor).toBe("dormindo");
    expect(f.texto).toMatch(/pausada/i);
  });

  it("meta batida: comemora com o nome", () => {
    const f = falaDoJab(entrada({ individual: estado({ atual: semana({ feitos: 3, cumprida: true }) }) }));
    expect(f.humor).toBe("comemorando");
    expect(f.texto).toContain("Ana");
  });

  it("treinou hoje e ainda falta: feliz e diz quanto falta", () => {
    const f = falaDoJab(entrada({ treinouHoje: true, individual: estado({ atual: semana({ feitos: 2 }) }) }));
    expect(f.humor).toBe("feliz");
    expect(f.texto).toContain("1 treino");
  });

  it("começo de semana depois de um escudo usado: mostra o casco", () => {
    const f = falaDoJab(
      entrada({
        individual: estado({
          atual: semana({ feitos: 0 }),
          ultimaFechada: fechada({ cumprida: false, feitos: 1, usouEscudo: true }),
        }),
      }),
    );
    expect(f.humor).toBe("escudo");
    expect(f.texto).toMatch(/casco/i);
  });

  it("começo de semana depois de perder a ofensiva: triste, mas chama de volta", () => {
    const f = falaDoJab(
      entrada({
        individual: estado({
          ofensiva: 0,
          atual: semana({ feitos: 0 }),
          ultimaFechada: fechada({ cumprida: false, feitos: 0, ofensiva: 0 }),
          semanas: [fechada({ ofensiva: 5 }), fechada({ cumprida: false, feitos: 0, ofensiva: 0 })],
        }),
      }),
    );
    expect(f.humor).toBe("triste");
  });

  it("semana fechada sem meta, mas sem ofensiva a perder: não fica triste", () => {
    const f = falaDoJab(
      entrada({
        individual: estado({
          ofensiva: 0,
          atual: semana({ feitos: 0 }),
          ultimaFechada: fechada({ cumprida: false, feitos: 0, ofensiva: 0 }),
          semanas: [fechada({ cumprida: false, feitos: 0, ofensiva: 0 })],
        }),
      }),
    );
    expect(f.humor).not.toBe("triste");
  });

  it("depois do primeiro treino da semana, o escudo usado não aparece mais", () => {
    const f = falaDoJab(
      entrada({
        individual: estado({
          atual: semana({ feitos: 1 }),
          ultimaFechada: fechada({ cumprida: false, usouEscudo: true }),
        }),
      }),
    );
    expect(f.humor).not.toBe("escudo");
  });

  it("faltam tantos treinos quantos dias restam: preocupado", () => {
    const f = falaDoJab(entrada({ hoje: "2026-12-05", individual: estado({ atual: semana({ feitos: 1 }) }) }));
    expect(f.humor).toBe("preocupado");
    expect(f.texto).toContain("2 treinos");
  });

  it("não dá mais para bater a meta: preocupado, sem cobrar o impossível", () => {
    const f = falaDoJab(entrada({ hoje: DOMINGO, individual: estado({ atual: semana({ feitos: 0 }) }) }));
    expect(f.humor).toBe("preocupado");
    expect(f.texto).toMatch(/próxima/i);
  });

  it("dia de rotina sem check-in: na guarda", () => {
    const f = falaDoJab(entrada({ diaDeRotina: true }));
    expect(f.humor).toBe("guarda");
    expect(f.texto).toMatch(/dia de treino/i);
  });

  it("semana que ainda não conta: explica quando começa", () => {
    const f = falaDoJab(entrada({ individual: estado({ atual: null }) }));
    expect(f.humor).toBe("guarda");
    expect(f.texto).toMatch(/segunda/i);
  });

  it("dia de folga com treino faltando: feliz e lembra que qualquer dia conta", () => {
    const f = falaDoJab(entrada());
    expect(f.humor).toBe("feliz");
    expect(f.texto).toContain("2 treinos");
  });

  it("a mesma situação dá a mesma frase o dia todo", () => {
    const a = falaDoJab(entrada({ individual: estado({ atual: semana({ feitos: 3, cumprida: true }) }) }));
    const b = falaDoJab(entrada({ individual: estado({ atual: semana({ feitos: 3, cumprida: true }) }) }));
    expect(a).toEqual(b);
  });
});

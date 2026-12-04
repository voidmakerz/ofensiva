import { describe, expect, it } from "vitest";
import { checkinValido } from "./contestacao";
import type { RotinaHist } from "./meta";
import { calcularOfensiva, podePausar } from "./ofensiva";
import { somarDias, type DataISO } from "./semana";

// 2026-01-05 é segunda-feira. Rotina seg, qua e sex: meta 3.
const S0 = "2026-01-05";
const rotina: RotinaHist[] = [{ dias: [1, 3, 5], valeAPartirDe: S0 }];
const sem = (k: number) => somarDias(S0, 7 * k);

// Padrão por semana a partir de S0: c = cumpriu (seg, qua, sex), f = falhou, p = pausada.
function historico(padrao: string) {
  const checkinsValidos: DataISO[] = [];
  const pausas: DataISO[] = [];
  [...padrao].forEach((ch, k) => {
    if (ch === "c") checkinsValidos.push(sem(k), somarDias(sem(k), 2), somarDias(sem(k), 4));
    if (ch === "p") pausas.push(sem(k));
  });
  // "hoje" é a segunda depois da última semana do padrão.
  return { rotinas: rotina, checkinsValidos, pausas, hoje: sem(padrao.length) };
}

describe("calcularOfensiva: básico", () => {
  it("sem rotina não há ofensiva", () => {
    const r = calcularOfensiva({ rotinas: [], checkinsValidos: [], pausas: [], hoje: S0 });
    expect(r).toMatchObject({ ofensiva: 0, escudos: 0, contadorEscudo: 0, atual: null });
  });

  it("cada semana cumprida soma 1", () => {
    const r = calcularOfensiva(historico("ccc"));
    expect(r).toMatchObject({ ofensiva: 3, escudos: 0, contadorEscudo: 3 });
    expect(r.semanas).toHaveLength(3);
  });

  it("a semana atual entra como parcial e não muda a ofensiva", () => {
    const h = historico("cc");
    h.checkinsValidos.push(sem(2), somarDias(sem(2), 1));
    const r = calcularOfensiva({ ...h, hoje: somarDias(sem(2), 2) });
    expect(r.ofensiva).toBe(2);
    expect(r.atual).toEqual({ segunda: sem(2), meta: 3, feitos: 2, cumprida: false, pausada: false });
  });

  it("reposição: treino fora da rotina e no fim de semana conta", () => {
    // ter, sáb e dom
    const checkinsValidos = [somarDias(S0, 1), somarDias(S0, 5), somarDias(S0, 6)];
    const r = calcularOfensiva({ rotinas: rotina, checkinsValidos, pausas: [], hoje: sem(1) });
    expect(r.ofensiva).toBe(1);
    expect(r.semanas[0]).toMatchObject({ meta: 3, feitos: 3, cumprida: true });
  });

  it("treinar além da meta não muda nada", () => {
    const h = historico("c");
    h.checkinsValidos.push(somarDias(S0, 1), somarDias(S0, 3));
    const r = calcularOfensiva(h);
    expect(r.semanas[0]).toMatchObject({ feitos: 5, cumprida: true });
    expect(r.ofensiva).toBe(1);
  });
});

describe("calcularOfensiva: primeira semana", () => {
  it("parcial: a meta conta só os dias a partir do início", () => {
    // Começa na quarta: qua e sex (meta 2).
    const rotinas = [{ dias: [1, 3, 5], valeAPartirDe: somarDias(S0, 2) }];
    const checkinsValidos = [somarDias(S0, 2), somarDias(S0, 4)];
    const r = calcularOfensiva({ rotinas, checkinsValidos, pausas: [], hoje: sem(1) });
    expect(r.semanas[0]).toMatchObject({ meta: 2, cumprida: true });
    expect(r.ofensiva).toBe(1);
  });

  it("sem dias restantes, a semana é ignorada e a contagem começa na segunda", () => {
    const rotinas = [{ dias: [1, 2], valeAPartirDe: somarDias(S0, 3) }];
    const r1 = calcularOfensiva({ rotinas, checkinsValidos: [], pausas: [], hoje: somarDias(S0, 4) });
    expect(r1.atual).toBeNull();
    const r2 = calcularOfensiva({ rotinas, checkinsValidos: [], pausas: [], hoje: sem(1) });
    expect(r2.semanas).toHaveLength(0);
    expect(r2.atual).toMatchObject({ segunda: sem(1), meta: 2 });
  });
});

describe("calcularOfensiva: escudo", () => {
  it("ganha 1 escudo a cada 4 semanas cumpridas", () => {
    expect(calcularOfensiva(historico("cccc"))).toMatchObject({ ofensiva: 4, escudos: 1, contadorEscudo: 0 });
  });

  it("guarda no máximo 2, e o contador zera mesmo no máximo", () => {
    expect(calcularOfensiva(historico("c".repeat(12)))).toMatchObject({ escudos: 2, contadorEscudo: 0 });
    expect(calcularOfensiva(historico("c".repeat(13)))).toMatchObject({ escudos: 2, contadorEscudo: 1 });
  });

  it("meta não cumprida com escudo: gasta o escudo, mantém a ofensiva e o contador", () => {
    const r = calcularOfensiva(historico("cccccf"));
    expect(r).toMatchObject({ ofensiva: 5, escudos: 0, contadorEscudo: 1 });
    expect(r.semanas[5]).toMatchObject({ cumprida: false, usouEscudo: true });
    expect(calcularOfensiva(historico("cccccfc"))).toMatchObject({ ofensiva: 6, contadorEscudo: 2 });
  });

  it("meta não cumprida sem escudo: zera a ofensiva e o contador", () => {
    expect(calcularOfensiva(historico("ccf"))).toMatchObject({ ofensiva: 0, escudos: 0, contadorEscudo: 0 });
  });
});

describe("calcularOfensiva: retorno", () => {
  it("depois de perder uma ofensiva de N ≥ 2, volta com floor(N/2) + 1", () => {
    const r = calcularOfensiva(historico("cccfc"));
    expect(r.ofensiva).toBe(2);
    expect(r.semanas[4].retorno).toBe(true);
  });

  it("ofensiva perdida de 1 não tem retorno", () => {
    expect(calcularOfensiva(historico("cfc")).ofensiva).toBe(1);
  });

  it("só vale se a semana anterior foi a perda", () => {
    expect(calcularOfensiva(historico("cccffc")).ofensiva).toBe(1);
  });

  it("semanas pausadas entre a perda e a volta não contam", () => {
    expect(calcularOfensiva(historico("cccfppc")).ofensiva).toBe(2);
  });

  it("só um retorno a cada 12 semanas de calendário", () => {
    // Retorno em S4; nova perda em S6; volta em S7 (3 semanas depois): sem retorno.
    expect(calcularOfensiva(historico("cccfccfc")).ofensiva).toBe(1);
    // Volta em S15 (11 semanas depois do retorno): ainda sem retorno.
    expect(calcularOfensiva(historico("cccfccf" + "p".repeat(8) + "c")).ofensiva).toBe(1);
    // Volta em S16 (12 semanas depois): retorno de novo, floor(3/2) + 1.
    expect(calcularOfensiva(historico("cccfccf" + "p".repeat(9) + "c")).ofensiva).toBe(2);
  });
});

describe("calcularOfensiva: pausa", () => {
  it("semana pausada não soma, não zera e não conta para o escudo", () => {
    expect(calcularOfensiva(historico("cpc"))).toMatchObject({ ofensiva: 2, contadorEscudo: 2 });
    expect(calcularOfensiva(historico("cfp"))).toMatchObject({ ofensiva: 0 });
    expect(calcularOfensiva(historico("ccpcc"))).toMatchObject({ ofensiva: 4, escudos: 1 });
  });

  it("uma pausa gravada no meio da semana pausa a semana inteira", () => {
    const h = historico("cfc");
    expect(calcularOfensiva({ ...h, pausas: [somarDias(sem(1), 3)] }).ofensiva).toBe(2);
  });

  it("a semana atual pausada aparece como pausada", () => {
    const h = historico("c");
    const r = calcularOfensiva({ ...h, pausas: [sem(1)] });
    expect(r.atual).toMatchObject({ segunda: sem(1), pausada: true });
  });
});

describe("calcularOfensiva: semanas sem grupo (D1)", () => {
  // Grupo 1 até a quarta da semana 1; grupo 2 a partir da terça da semana 3. Semana 2 sem grupo.
  const periodos = [
    { entrouEm: S0, saiuEm: somarDias(sem(1), 2) },
    { entrouEm: somarDias(sem(3), 1), saiuEm: null },
  ];

  it("semana sem grupo nenhum conta como pausada: não soma, não zera e não gasta escudo", () => {
    const h = historico("ccfc");
    expect(calcularOfensiva(h).ofensiva).toBe(2); // zera e volta pelo retorno
    const r = calcularOfensiva({ ...h, periodos });
    expect(r).toMatchObject({ ofensiva: 3, contadorEscudo: 3 });
    expect(r.semanas[2]).toMatchObject({ segunda: sem(2), pausada: true });
  });

  it("semana com um dia em grupo conta normalmente", () => {
    const h = historico("cfff");
    const r = calcularOfensiva({ ...h, periodos });
    expect(r.semanas[1]).toMatchObject({ pausada: false, cumprida: false });
    expect(r.semanas[3]).toMatchObject({ pausada: false, cumprida: false });
  });

  it("a semana atual sem grupo aparece como pausada", () => {
    const h = historico("cc");
    const r = calcularOfensiva({ ...h, periodos: [{ entrouEm: S0, saiuEm: somarDias(sem(1), 6) }] });
    expect(r.atual).toMatchObject({ segunda: sem(2), pausada: true });
  });

  it("sem períodos informados, toda semana conta", () => {
    expect(calcularOfensiva({ ...historico("ccfc"), periodos: undefined }).ofensiva).toBe(2);
  });
});

describe("calcularOfensiva: contestação e semana provisória", () => {
  it("um check-in anulado muda o passado", () => {
    const h = historico("cc");
    expect(calcularOfensiva(h).ofensiva).toBe(2);
    // 2 de 3 colegas contestaram o check-in de segunda da primeira semana.
    const contestacoes = new Map([[sem(0), 2]]);
    const validos = h.checkinsValidos.filter((d) => checkinValido(contestacoes.get(d) ?? 0, 3));
    expect(calcularOfensiva({ ...h, checkinsValidos: validos }).ofensiva).toBe(1);
  });

  it("a semana que acabou fica provisória até a terça seguinte", () => {
    const h = historico("cc");
    const terca = calcularOfensiva({ ...h, hoje: somarDias(sem(2), 1) });
    expect(terca.ultimaFechada).toMatchObject({ segunda: sem(1), provisoria: true });
    const quarta = calcularOfensiva({ ...h, hoje: somarDias(sem(2), 2) });
    expect(quarta.ultimaFechada).toMatchObject({ segunda: sem(1), provisoria: false });
  });
});

describe("podePausar", () => {
  const hoje = "2026-12-09"; // quarta
  it("pode pausar a semana atual e as futuras", () => {
    expect(podePausar([], "2026-12-07", hoje)).toBe(true);
    expect(podePausar([], "2026-12-21", hoje)).toBe(true);
  });

  it("não pode pausar semana passada nem pausar duas vezes", () => {
    expect(podePausar([], "2026-11-30", hoje)).toBe(false);
    expect(podePausar(["2026-12-07"], "2026-12-07", hoje)).toBe(false);
  });

  it("trata qualquer dia como a semana inteira", () => {
    expect(podePausar(["2026-12-07"], "2026-12-09", hoje)).toBe(false);
    expect(podePausar(["2026-12-09"], "2026-12-07", hoje)).toBe(false);
  });

  it("no máximo 4 por ano, contando o ano do domingo da semana", () => {
    const quatro = ["2026-02-02", "2026-03-02", "2026-04-06", "2026-05-04"];
    expect(podePausar(quatro, "2026-12-14", hoje)).toBe(false);
    // A semana de 28/12 termina em 03/01/2027: conta para 2027.
    expect(podePausar(quatro, "2026-12-28", hoje)).toBe(true);
    // Uma pausa da semana de 29/12/2025 (domingo em 2026) conta para 2026.
    expect(podePausar(["2025-12-29", ...quatro.slice(0, 3)], "2026-12-14", hoje)).toBe(false);
  });
});

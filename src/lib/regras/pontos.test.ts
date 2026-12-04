import { describe, expect, it } from "vitest";
import { ordenarRanking, pontosDaSemana, pontosDoMembro, pontosDoMes } from "./pontos";

describe("pontosDaSemana", () => {
  it("round(min(feitos, meta) / meta × 100)", () => {
    expect(pontosDaSemana(2, 3, false)).toBe(67);
    expect(pontosDaSemana(1, 3, false)).toBe(33);
    expect(pontosDaSemana(3, 3, false)).toBe(100);
    expect(pontosDaSemana(0, 4, false)).toBe(0);
  });

  it("treinar além da meta não dá ponto extra", () => {
    expect(pontosDaSemana(5, 3, false)).toBe(100);
  });

  it("semana pausada vale 0", () => {
    expect(pontosDaSemana(3, 3, true)).toBe(0);
  });
});

describe("pontosDoMes", () => {
  const semanas = [
    { segunda: "2026-11-30", meta: 2, feitos: 2, pausada: false }, // domingo 06/12: dezembro
    { segunda: "2026-12-21", meta: 3, feitos: 2, pausada: false }, // domingo 27/12: dezembro
    { segunda: "2026-12-28", meta: 2, feitos: 1, pausada: false }, // domingo 03/01: janeiro
  ];

  it("soma as semanas cujo domingo cai no mês", () => {
    expect(pontosDoMes(semanas, "2026-12")).toBe(167);
    expect(pontosDoMes(semanas, "2027-01")).toBe(50);
    expect(pontosDoMes(semanas, "2026-11")).toBe(0);
  });
});

describe("pontosDoMembro", () => {
  // 2026-11-30 é segunda; a semana termina em 06/12. Rotina seg, qua e sex: meta 3.
  const rotinas = [{ dias: [1, 3, 5], valeAPartirDe: "2026-11-02" }];
  const periodos = [{ entrouEm: "2026-11-02", saiuEm: null }];

  it("soma as semanas fechadas do mês e mostra a semana atual à parte", () => {
    const checkinsValidos = [
      "2026-11-30", "2026-12-02", "2026-12-04", // semana de 30/11: 3 de 3 = 100 (domingo em dezembro)
      "2026-12-07", "2026-12-09", // semana de 07/12: 2 de 3 = 67
      "2026-12-14", // semana atual: 1 de 3 = 33
    ];
    const r = pontosDoMembro({ rotinas, checkinsValidos, pausas: [], periodos }, "2026-12-16");
    expect(r).toEqual({ mes: 167, semana: 33 });
  });

  it("semana pausada vale 0", () => {
    const r = pontosDoMembro(
      { rotinas, checkinsValidos: ["2026-12-07"], pausas: ["2026-12-07"], periodos },
      "2026-12-16",
    );
    expect(r.mes).toBe(0);
  });

  it("sem rotina na semana atual, a parcial é null", () => {
    expect(pontosDoMembro({ rotinas: [], checkinsValidos: [], pausas: [], periodos }, "2026-12-16")).toEqual({
      mes: 0,
      semana: null,
    });
  });
});

describe("ordenarRanking", () => {
  it("ordena pelos pontos do mês, depois pela semana e pelo nome, com empate na mesma posição", () => {
    const r = ordenarRanking([
      { id: "a", nome: "Bruno", mes: 100, semana: 33 },
      { id: "b", nome: "Ana", mes: 100, semana: 33 },
      { id: "c", nome: "Caio", mes: 200, semana: null },
      { id: "d", nome: "Duda", mes: 100, semana: 67 },
    ]);
    expect(r.map((x) => [x.nome, x.posicao])).toEqual([
      ["Caio", 1],
      ["Duda", 2],
      ["Ana", 3],
      ["Bruno", 3],
    ]);
  });
});

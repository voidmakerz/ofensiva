import { describe, expect, it } from "vitest";
import { pontosDaSemana, pontosDoMes } from "./pontos";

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

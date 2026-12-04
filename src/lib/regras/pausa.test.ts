import { describe, expect, it } from "vitest";
import { resumoPausas } from "./pausa";

// 2026-12-07 é segunda-feira.
describe("resumoPausas", () => {
  it("oferece a semana atual e a próxima", () => {
    const r = resumoPausas([], "2026-12-09");
    expect(r.semanas).toEqual([
      { segunda: "2026-12-07", rotulo: "Esta semana", pausada: false, podePausar: true },
      { segunda: "2026-12-14", rotulo: "Próxima semana", pausada: false, podePausar: true },
    ]);
    expect(r).toMatchObject({ ano: "2026", usadas: 0, limite: 4 });
  });

  it("marca as semanas pausadas e conta as do ano pelo domingo", () => {
    const pausas = ["2026-01-05", "2026-12-07", "2025-12-29"]; // a de 29/12/2025 termina em 2026
    const r = resumoPausas(pausas, "2026-12-07");
    expect(r.semanas[0]).toMatchObject({ pausada: true, podePausar: false });
    expect(r.usadas).toBe(3);
    expect(r.doAno).toEqual(["2025-12-29", "2026-01-05", "2026-12-07"]);
  });

  it("no limite do ano não deixa pausar mais", () => {
    const pausas = ["2026-01-05", "2026-02-02", "2026-03-02", "2026-04-06"];
    const r = resumoPausas(pausas, "2026-12-09");
    expect(r.usadas).toBe(4);
    expect(r.semanas.map((s) => s.podePausar)).toEqual([false, false]);
  });

  it("a próxima semana de outro ano usa o limite do outro ano", () => {
    // 2026-12-28 é segunda; a semana termina em 03/01/2027.
    const pausas = ["2026-01-05", "2026-02-02", "2026-03-02", "2026-04-06"];
    const r = resumoPausas(pausas, "2026-12-23");
    expect(r.semanas[0].podePausar).toBe(false);
    expect(r.semanas[1]).toMatchObject({ segunda: "2026-12-28", podePausar: true });
  });
});

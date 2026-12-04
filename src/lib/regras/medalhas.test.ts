import { describe, expect, it } from "vitest";
import { MEDALHAS, medalhasConquistadas, recompensasParaLiberar } from "./medalhas";

const semana = (segunda: string, ofensiva: number) => ({ segunda, ofensiva });

describe("medalhasConquistadas", () => {
  it("sem check-in e sem ofensiva não há medalha", () => {
    expect(medalhasConquistadas({ fezCheckin: false, semanas: [] })).toEqual([]);
  });

  it("o 1º check-in dá medalha", () => {
    expect(medalhasConquistadas({ fezCheckin: true, semanas: [] })).toEqual(["primeiro_checkin"]);
  });

  it("vale a maior ofensiva já alcançada numa semana fechada, mesmo que tenha caído depois", () => {
    const semanas = [semana("2026-01-05", 1), semana("2026-01-12", 2), semana("2026-01-19", 3), semana("2026-01-26", 4), semana("2026-02-02", 0)];
    expect(medalhasConquistadas({ fezCheckin: true, semanas })).toEqual(["primeiro_checkin", "ofensiva_2", "ofensiva_4"]);
  });

  it("os códigos são os do documento", () => {
    expect(MEDALHAS.map((m) => m.codigo)).toEqual([
      "primeiro_checkin", "ofensiva_2", "ofensiva_4", "ofensiva_8", "ofensiva_12", "ofensiva_26", "ofensiva_52",
    ]);
    const tudo = medalhasConquistadas({ fezCheckin: true, semanas: [semana("2027-01-04", 52)] });
    expect(tudo).toHaveLength(7);
  });
});

describe("recompensasParaLiberar", () => {
  const r = (id: string, semanas: number, criadoEm = "2026-01-01", liberada = false) => ({ id, semanas, criadoEm, liberada });

  it("libera na hora quando a ofensiva atual já chegou a N", () => {
    expect(recompensasParaLiberar([r("a", 3), r("b", 4)], { ofensiva: 3, semanas: [] })).toEqual(["a"]);
  });

  it("libera se a ofensiva chegou a N numa semana que terminou depois do cadastro, mesmo que tenha caído", () => {
    const semanas = [semana("2026-01-05", 4), semana("2026-01-12", 0)]; // a 1ª termina em 11/01
    expect(recompensasParaLiberar([r("a", 4, "2026-01-11")], { ofensiva: 0, semanas })).toEqual(["a"]);
    expect(recompensasParaLiberar([r("a", 4, "2026-01-12")], { ofensiva: 0, semanas })).toEqual([]);
  });

  it("semana pausada só repete a ofensiva anterior: não libera depois do cadastro", () => {
    const semanas = [semana("2026-01-05", 4), { segunda: "2026-01-12", ofensiva: 4, pausada: true }, semana("2026-01-19", 0)];
    expect(recompensasParaLiberar([r("a", 4, "2026-01-15")], { ofensiva: 0, semanas })).toEqual([]);
  });

  it("cada uma libera uma vez", () => {
    expect(recompensasParaLiberar([r("a", 1, "2026-01-01", true)], { ofensiva: 5, semanas: [] })).toEqual([]);
  });
});

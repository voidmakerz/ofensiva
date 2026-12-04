import { describe, expect, it } from "vitest";
import { dataLocalSP } from "@/lib/datas";
import {
  diaDaSemana,
  diasEntre,
  domingoDa,
  numeroDoDia,
  segundaDa,
  semanaProvisoria,
  semanasEntre,
  somarDias,
} from "./semana";

// 2026-12-07 é segunda-feira.
describe("somarDias e diasEntre", () => {
  it("vira o mês e o ano", () => {
    expect(somarDias("2026-11-30", 1)).toBe("2026-12-01");
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(somarDias("2027-01-01", -1)).toBe("2026-12-31");
    expect(somarDias("2028-02-28", 1)).toBe("2028-02-29");
    expect(diasEntre("2026-12-31", "2027-01-02")).toBe(2);
  });
});

describe("diaDaSemana, segundaDa e domingoDa", () => {
  it("1 é segunda e 7 é domingo", () => {
    expect(diaDaSemana("2026-12-07")).toBe(1);
    expect(diaDaSemana("2026-12-13")).toBe(7);
  });

  it("a semana vai de segunda a domingo", () => {
    expect(segundaDa("2026-12-07")).toBe("2026-12-07");
    expect(segundaDa("2026-12-13")).toBe("2026-12-07");
    expect(domingoDa("2026-12-09")).toBe("2026-12-13");
  });

  it("a semana atravessa a virada do ano", () => {
    // 2027-01-01 é sexta.
    expect(segundaDa("2027-01-01")).toBe("2026-12-28");
    expect(domingoDa("2026-12-28")).toBe("2027-01-03");
  });

  it("23:59 de domingo e 00:00 de segunda em São Paulo caem em semanas diferentes", () => {
    const domingoNoite = dataLocalSP(new Date("2026-12-14T02:59:59Z"));
    const segundaCedo = dataLocalSP(new Date("2026-12-14T03:00:00Z"));
    expect(segundaDa(domingoNoite)).toBe("2026-12-07");
    expect(segundaDa(segundaCedo)).toBe("2026-12-14");
  });
});

describe("semanasEntre", () => {
  it("conta semanas de calendário entre segundas", () => {
    expect(semanasEntre("2026-12-07", "2026-12-07")).toBe(0);
    expect(semanasEntre("2026-12-07", "2027-03-01")).toBe(12);
  });
});

describe("semanaProvisoria", () => {
  const seg = "2026-12-07";
  it("a semana em andamento não é provisória", () => {
    expect(semanaProvisoria(seg, "2026-12-13")).toBe(false);
  });
  it("fica provisória da segunda seguinte até a terça seguinte", () => {
    expect(semanaProvisoria(seg, "2026-12-14")).toBe(true);
    expect(semanaProvisoria(seg, "2026-12-15")).toBe(true);
  });
  it("fecha na quarta seguinte", () => {
    expect(semanaProvisoria(seg, "2026-12-16")).toBe(false);
  });
});

describe("numeroDoDia", () => {
  it("dias seguidos têm números seguidos", () => {
    expect(numeroDoDia("2027-01-01") - numeroDoDia("2026-12-31")).toBe(1);
  });
});

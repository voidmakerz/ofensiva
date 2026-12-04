import { describe, expect, it } from "vitest";
import { checkinValido, podeContestar } from "./contestacao";

describe("checkinValido", () => {
  it("deixa de valer quando mais da metade dos outros membros contesta", () => {
    expect(checkinValido(1, 2)).toBe(true); // metade exata ainda vale
    expect(checkinValido(2, 2)).toBe(false);
    expect(checkinValido(1, 3)).toBe(true);
    expect(checkinValido(2, 3)).toBe(false);
    expect(checkinValido(1, 1)).toBe(false);
  });

  it("sem contestação vale", () => {
    expect(checkinValido(0, 4)).toBe(true);
  });

  it("quem está sozinho no grupo não pode ser contestado", () => {
    expect(checkinValido(0, 0)).toBe(true);
    expect(checkinValido(3, 0)).toBe(true);
  });
});

describe("podeContestar", () => {
  const criadoEm = "2026-01-05T12:00:00.000Z";
  const base = {
    meu: false,
    criadoEm,
    minhaEntrada: "2026-01-01T00:00:00.000Z",
    jaContestei: false,
    agora: new Date("2026-01-06T12:00:00.000Z"),
  };

  it("quem já era do grupo pode contestar nas primeiras 48h", () => {
    expect(podeContestar(base)).toBe(true);
    expect(podeContestar({ ...base, agora: new Date("2026-01-07T12:00:00.000Z") })).toBe(true);
  });

  it("depois de 48h não pode", () => {
    expect(podeContestar({ ...base, agora: new Date("2026-01-07T12:00:00.001Z") })).toBe(false);
  });

  it("o autor não contesta o próprio check-in", () => {
    expect(podeContestar({ ...base, meu: true })).toBe(false);
  });

  it("quem entrou depois do check-in não contesta", () => {
    expect(podeContestar({ ...base, minhaEntrada: "2026-01-05T12:00:00.001Z" })).toBe(false);
    expect(podeContestar({ ...base, minhaEntrada: criadoEm })).toBe(true);
  });

  it("cada pessoa contesta uma vez", () => {
    expect(podeContestar({ ...base, jaContestei: true })).toBe(false);
  });

  it("sem participação ativa não contesta", () => {
    expect(podeContestar({ ...base, minhaEntrada: null })).toBe(false);
  });
});

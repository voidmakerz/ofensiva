import { describe, expect, it } from "vitest";
import { checkinValido } from "./contestacao";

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

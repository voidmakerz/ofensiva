import { describe, expect, it } from "vitest";
import { descreverDias, validarDias } from "./rotina";

describe("validarDias", () => {
  it("ordena e remove repetidos", () => {
    expect(validarDias([4, 2, 3, 3])).toEqual([2, 3, 4]);
  });

  it("recusa quantidade fora de 2..6 e dias fora de 1..7", () => {
    expect(validarDias([1])).toBeNull();
    expect(validarDias([1, 2, 3, 4, 5, 6, 7])).toBeNull();
    expect(validarDias([0, 2])).toBeNull();
    expect(validarDias([1, 8])).toBeNull();
    expect(validarDias([1.5, 2])).toBeNull();
  });
});

describe("descreverDias", () => {
  it("junta com vírgula e 'e'", () => {
    expect(descreverDias([2, 3, 4])).toBe("Ter, Qua e Qui");
    expect(descreverDias([6, 7])).toBe("Sáb e Dom");
  });
});

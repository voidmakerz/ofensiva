import { describe, expect, it } from "vitest";
import { fotoPathValido, modalidadeValida } from "./modalidades";

const U = "aaaaaaaa-0000-0000-0000-000000000001";
const F = "123e4567-e89b-12d3-a456-426614174000";

describe("fotoPathValido", () => {
  it("aceita {userId}/{uuid}.jpg", () => expect(fotoPathValido(`${U}/${F}.jpg`, U)).toBe(true));
  it("rejeita pasta de outro usuário", () =>
    expect(fotoPathValido(`bbbbbbbb-0000-0000-0000-000000000002/${F}.jpg`, U)).toBe(false));
  it("rejeita traversal e nomes livres", () => {
    expect(fotoPathValido(`${U}/../x.jpg`, U)).toBe(false);
    expect(fotoPathValido(`${U}/x.jpg`, U)).toBe(false);
    expect(fotoPathValido(`${U}/${F}.jpg/extra`, U)).toBe(false);
  });
});

describe("modalidadeValida", () => {
  it("só aceita as três", () => {
    expect(modalidadeValida("boxe")).toBe(true);
    expect(modalidadeValida("yoga")).toBe(false);
  });
});

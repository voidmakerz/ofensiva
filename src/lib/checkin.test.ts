import { describe, expect, it } from "vitest";
import { caminhoFotoCheckin, fotoCheckinValida, validarComentario } from "./checkin";

const G = "11111111-1111-4111-8111-111111111111";
const U = "22222222-2222-4222-8222-222222222222";
const F = "33333333-3333-4333-8333-333333333333";

describe("caminhoFotoCheckin", () => {
  it("monta grupo/usuario/uuid.jpg", () => {
    expect(caminhoFotoCheckin("g", "u", "x")).toBe("g/u/x.jpg");
  });
});

describe("fotoCheckinValida", () => {
  it("aceita o caminho do próprio grupo e usuário", () => {
    expect(fotoCheckinValida(`${G}/${U}/${F}.jpg`, G, U)).toBe(true);
  });
  it("recusa outro usuário, outro grupo, ../ e uuid inválido", () => {
    expect(fotoCheckinValida(`${G}/${F}/${F}.jpg`, G, U)).toBe(false);
    expect(fotoCheckinValida(`${F}/${U}/${F}.jpg`, G, U)).toBe(false);
    expect(fotoCheckinValida(`${G}/${U}/../${F}.jpg`, G, U)).toBe(false);
    expect(fotoCheckinValida(`${G}/${U}/nao-e-uuid.jpg`, G, U)).toBe(false);
    expect(fotoCheckinValida(`${G}/${U}/${F}.png`, G, U)).toBe(false);
  });
});

describe("validarComentario", () => {
  it("apara o texto", () => {
    expect(validarComentario("  oi  ")).toEqual({ valor: "oi" });
  });
  it("vazio vira null", () => {
    expect(validarComentario("   ")).toEqual({ valor: null });
  });
  it("mais de 280 caracteres é inválido", () => {
    expect(validarComentario("a".repeat(280))).toEqual({ valor: "a".repeat(280) });
    expect(validarComentario("a".repeat(281))).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { metaDaSemana, primeiraSegunda, rotinaDaSemana, type RotinaHist } from "./meta";

// 2026-12-07 é segunda-feira; 2026-12-09 é quarta.
const ter_qua_qui: RotinaHist = { dias: [2, 3, 4], valeAPartirDe: "2026-12-09" };

describe("metaDaSemana", () => {
  it("antes da primeira rotina não há meta", () => {
    expect(metaDaSemana([ter_qua_qui], "2026-11-30")).toBeNull();
    expect(metaDaSemana([], "2026-12-07")).toBeNull();
  });

  it("primeira semana parcial: conta os dias da rotina do início até domingo", () => {
    // Começa na quarta: qua e qui entram, ter não.
    expect(metaDaSemana([ter_qua_qui], "2026-12-07")).toEqual({ meta: 2, inicio: "2026-12-09" });
  });

  it("primeira semana com 1 dia restante tem meta 1", () => {
    const r: RotinaHist = { dias: [2, 3, 4], valeAPartirDe: "2026-12-10" };
    expect(metaDaSemana([r], "2026-12-07")).toEqual({ meta: 1, inicio: "2026-12-10" });
  });

  it("primeira semana sem dias restantes é ignorada e a contagem começa na segunda", () => {
    const r: RotinaHist = { dias: [2, 3, 4], valeAPartirDe: "2026-12-11" };
    expect(metaDaSemana([r], "2026-12-07")).toBeNull();
    expect(metaDaSemana([r], "2026-12-14")).toEqual({ meta: 3, inicio: "2026-12-14" });
  });

  it("primeira rotina numa segunda vale a semana inteira", () => {
    const r: RotinaHist = { dias: [1, 3], valeAPartirDe: "2026-12-07" };
    expect(metaDaSemana([r], "2026-12-07")).toEqual({ meta: 2, inicio: "2026-12-07" });
  });

  it("fim de semana na rotina conta para a meta", () => {
    const r: RotinaHist = { dias: [6, 7], valeAPartirDe: "2026-12-11" };
    expect(metaDaSemana([r], "2026-12-07")).toEqual({ meta: 2, inicio: "2026-12-11" });
  });

  it("a troca de rotina vale a partir da segunda seguinte", () => {
    const nova: RotinaHist = { dias: [1, 2, 3, 4, 5], valeAPartirDe: "2026-12-14" };
    const rotinas = [nova, ter_qua_qui]; // ordem não importa
    expect(metaDaSemana(rotinas, "2026-12-07")?.meta).toBe(2);
    expect(metaDaSemana(rotinas, "2026-12-14")).toEqual({ meta: 5, inicio: "2026-12-14" });
    expect(metaDaSemana(rotinas, "2026-12-21")?.meta).toBe(5);
  });
});

describe("rotinaDaSemana e primeiraSegunda", () => {
  it("escolhe a rotina mais recente que já vale na semana", () => {
    const nova: RotinaHist = { dias: [1, 5], valeAPartirDe: "2026-12-14" };
    expect(rotinaDaSemana([ter_qua_qui, nova], "2026-12-07")).toBe(ter_qua_qui);
    expect(rotinaDaSemana([ter_qua_qui, nova], "2026-12-14")).toBe(nova);
  });

  it("primeiraSegunda é a segunda da semana da primeira rotina", () => {
    expect(primeiraSegunda([ter_qua_qui])).toBe("2026-12-07");
    expect(primeiraSegunda([])).toBeNull();
  });
});

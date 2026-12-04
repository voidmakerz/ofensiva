import { describe, expect, it } from "vitest";
import { calcularOfensivaGrupo, minimoParaContar, type MembroHist } from "./grupo";
import { somarDias, type DataISO } from "./semana";

// 2026-01-05 é segunda-feira. Rotina seg e qua: meta 2.
const S0 = "2026-01-05";
const sem = (k: number) => somarDias(S0, 7 * k);

// c = cumpriu, f = falhou, p = pausada, - = ainda não estava no grupo / sem rotina.
function membro(padrao: string, extra: Partial<MembroHist> = {}): MembroHist {
  const inicio = padrao.search(/[^-]/);
  const checkinsValidos: DataISO[] = [];
  const pausas: DataISO[] = [];
  [...padrao].forEach((ch, k) => {
    if (ch === "c") checkinsValidos.push(sem(k), somarDias(sem(k), 2));
    if (ch === "p") pausas.push(sem(k));
  });
  return {
    periodos: [{ entrouEm: sem(inicio), saiuEm: null }],
    rotinas: [{ dias: [1, 3], valeAPartirDe: sem(inicio) }],
    checkinsValidos,
    pausas,
    ...extra,
  };
}

describe("minimoParaContar", () => {
  it("max(1, floor(0,8 × participantes))", () => {
    expect(minimoParaContar(1)).toBe(1);
    expect(minimoParaContar(2)).toBe(1);
    expect(minimoParaContar(3)).toBe(2);
    expect(minimoParaContar(5)).toBe(4);
    expect(minimoParaContar(10)).toBe(8);
  });
});

describe("calcularOfensivaGrupo", () => {
  it("1 participante: conta se ele cumprir", () => {
    expect(calcularOfensivaGrupo({ membros: [membro("cc")], hoje: sem(2) }).ofensiva).toBe(2);
    expect(calcularOfensivaGrupo({ membros: [membro("ccf")], hoje: sem(3) }).ofensiva).toBe(0);
  });

  it("2 participantes: basta 1 cumprir", () => {
    const r = calcularOfensivaGrupo({ membros: [membro("cc"), membro("fc")], hoje: sem(2) });
    expect(r.ofensiva).toBe(2);
    expect(r.semanas[0]).toMatchObject({ participantes: 2, cumpriram: 1, necessarios: 1, contou: true });
  });

  it("5 participantes: precisam de 4", () => {
    const quatro = [membro("c"), membro("c"), membro("c"), membro("c"), membro("f")];
    expect(calcularOfensivaGrupo({ membros: quatro, hoje: sem(1) }).ofensiva).toBe(1);
    const tres = [membro("c"), membro("c"), membro("c"), membro("f"), membro("f")];
    const r = calcularOfensivaGrupo({ membros: tres, hoje: sem(1) });
    expect(r.semanas[0]).toMatchObject({ participantes: 5, cumpriram: 3, necessarios: 4, contou: false });
    expect(r.ofensiva).toBe(0);
  });

  it("quem pausou não participa", () => {
    // O único que falhou pausou: os outros 4 de 4 cumpriram.
    const membros = [membro("c"), membro("c"), membro("c"), membro("c"), membro("p")];
    const r = calcularOfensivaGrupo({ membros, hoje: sem(1) });
    expect(r.semanas[0]).toMatchObject({ participantes: 4, cumpriram: 4, contou: true });
  });

  it("semana sem participantes é ignorada", () => {
    const r = calcularOfensivaGrupo({ membros: [membro("cpc"), membro("cpc")], hoje: sem(3) });
    expect(r.ofensiva).toBe(2);
    expect(r.semanas).toHaveLength(2);
  });

  it("membro na primeira semana parcial participa", () => {
    // B entra numa quarta (só qua conta: meta 1) e não treina: com 2 participantes, 1 basta.
    const b = membro("-", {
      periodos: [{ entrouEm: somarDias(S0, 2), saiuEm: null }],
      rotinas: [{ dias: [1, 3], valeAPartirDe: somarDias(S0, 2) }],
    });
    const r = calcularOfensivaGrupo({ membros: [membro("c"), b], hoje: sem(1) });
    expect(r.semanas[0]).toMatchObject({ participantes: 2, cumpriram: 1, contou: true });
  });

  it("ex-membro participa até a semana em que saiu", () => {
    const ex = membro("fff", { periodos: [{ entrouEm: S0, saiuEm: somarDias(sem(1), 2) }] });
    const r = calcularOfensivaGrupo({ membros: [membro("ccc"), membro("ccc"), membro("ccc"), ex], hoje: sem(3) });
    expect(r.semanas.map((s) => s.participantes)).toEqual([4, 4, 3]);
    // 4 participantes precisam de 3: as três semanas contam.
    expect(r.ofensiva).toBe(3);
  });

  it("quem saiu e voltou participa só nas semanas em que estava no grupo", () => {
    const volta = membro("ffff", {
      periodos: [
        { entrouEm: S0, saiuEm: S0 },
        { entrouEm: sem(2), saiuEm: null },
      ],
    });
    const r = calcularOfensivaGrupo({ membros: [membro("cccc"), volta], hoje: sem(4) });
    expect(r.semanas.map((s) => s.participantes)).toEqual([2, 1, 2, 2]);
  });

  it("a semana atual mostra o progresso sem mudar a ofensiva", () => {
    const a = membro("cc");
    const b = membro("c-");
    const r = calcularOfensivaGrupo({ membros: [a, b], hoje: somarDias(sem(1), 3) });
    expect(r.ofensiva).toBe(1);
    expect(r.atual).toEqual({ participantes: 2, cumpriram: 1, necessarios: 1 });
  });

  it("sem membros com rotina não há ofensiva", () => {
    const r = calcularOfensivaGrupo({ membros: [], hoje: sem(1) });
    expect(r).toMatchObject({ ofensiva: 0, atual: null, semanas: [] });
  });
});

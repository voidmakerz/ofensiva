import { describe, expect, it } from "vitest";
import {
  ALCANCE,
  anguloDaLuva,
  bracoDaPose,
  EXERCICIOS,
  linhaDoTempo,
  noMundo,
  OMBRO_D,
  OMBRO_E,
  type Pose,
} from "./mascote-animacao";

const distancia = ([ax, ay]: readonly [number, number], [bx, by]: readonly [number, number]) =>
  Math.hypot(ax - bx, ay - by);

const todasAsPoses = EXERCICIOS.flatMap((e) => e.poses.map((p) => ({ nome: e.nome, pose: p.pose })));

describe("noMundo", () => {
  it("pose neutra não mexe no ponto", () => {
    const neutra: Pose = { luvaE: [0, 0], luvaD: [0, 0], corpoY: 0, inclina: 0, achata: 1 };
    expect(noMundo(neutra, [64, 122])).toEqual([64, 122]);
  });

  it("achatar mantém os pés no chão e baixa o ombro", () => {
    const agachado: Pose = { luvaE: [0, 0], luvaD: [0, 0], corpoY: 0, inclina: 0, achata: 0.5 };
    expect(noMundo(agachado, [100, 199])).toEqual([100, 199]);
    expect(noMundo(agachado, [64, 122])[1]).toBeCloseTo(160.5);
  });

  it("subir o corpo leva o ombro junto", () => {
    const subiu: Pose = { luvaE: [0, 0], luvaD: [0, 0], corpoY: -50, inclina: 0, achata: 1 };
    expect(noMundo(subiu, [64, 122])).toEqual([64, 72]);
  });
});

describe("poses dos exercícios", () => {
  it.each(todasAsPoses)("$nome: o braço sai do ombro e termina no centro da luva", ({ pose }) => {
    const esquerdo = bracoDaPose(pose, "E");
    const direito = bracoDaPose(pose, "D");
    expect(esquerdo.de).toEqual(noMundo(pose, OMBRO_E));
    expect(esquerdo.ate).toEqual(pose.luvaE);
    expect(direito.de).toEqual(noMundo(pose, OMBRO_D));
    expect(direito.ate).toEqual(pose.luvaD);
  });

  it.each(todasAsPoses)("$nome: a luva fica a uma distância que o braço alcança", ({ pose }) => {
    for (const lado of ["E", "D"] as const) {
      const { de, ate } = bracoDaPose(pose, lado);
      const d = distancia(de, ate);
      expect(d).toBeGreaterThanOrEqual(ALCANCE.min);
      expect(d).toBeLessThanOrEqual(ALCANCE.max);
    }
  });

  it.each(EXERCICIOS)("$nome termina na pose em que começa (loop sem salto)", (e) => {
    expect(e.poses[0].t).toBe(0);
    expect(e.poses.at(-1)?.t).toBe(1);
    expect(e.poses.at(-1)?.pose).toEqual(e.poses[0].pose);
  });

  it("na barra as luvas ficam paradas na barra", () => {
    const barra = EXERCICIOS.find((e) => e.nome === "barra");
    const luvas = new Set(barra?.poses.map((p) => `${p.pose.luvaE}|${p.pose.luvaD}`));
    expect(luvas.size).toBe(1);
  });
});

describe("linhaDoTempo", () => {
  const linha = linhaDoTempo(EXERCICIOS);

  it("a duração é a soma das repetições de todos os exercícios", () => {
    const soma = EXERCICIOS.reduce((t, e) => t + e.duracao * e.repeticoes, 0);
    expect(linha.duracao).toBeCloseTo(soma);
  });

  it("cada trilha vai de 0 a 1, sempre crescendo, com uma pose por instante", () => {
    for (const trilha of linha.trilhas) {
      expect(trilha.tempos[0]).toBe(0);
      expect(trilha.tempos.at(-1)).toBe(1);
      for (let i = 1; i < trilha.tempos.length; i++) {
        expect(trilha.tempos[i]).toBeGreaterThan(trilha.tempos[i - 1]);
      }
      expect(trilha.poses).toHaveLength(trilha.tempos.length);
      expect(trilha.poses.at(-1)).toEqual(trilha.poses[0]);
    }
  });

  it("nunca mostra dois Jabs ao mesmo tempo", () => {
    for (let t = 0; t <= 1; t += 0.002) {
      const visiveis = linha.trilhas.filter((tr) => opacidadeEm(tr.opacidade, t) > 0.01);
      expect(visiveis.length).toBeLessThanOrEqual(1);
    }
  });

  it("cada exercício aparece inteiro, e a troca é rápida", () => {
    for (const tr of linha.trilhas) expect(Math.max(...tr.opacidade.valores)).toBe(1);
    let vazio = 0;
    let maiorVazio = 0;
    const passo = 0.001;
    for (let t = 0; t <= 1; t += passo) {
      const algum = linha.trilhas.some((tr) => opacidadeEm(tr.opacidade, t) > 0.5);
      vazio = algum ? 0 : vazio + passo * linha.duracao;
      maiorVazio = Math.max(maiorVazio, vazio);
    }
    expect(maiorVazio).toBeLessThan(0.3); // segundos
  });
});

describe("anguloDaLuva", () => {
  it("o punho da luva aponta para o braço", () => {
    // Braço reto para baixo do ombro: luva sem giro.
    const reta: Pose = { luvaE: [64, 160], luvaD: [136, 160], corpoY: 0, inclina: 0, achata: 1 };
    expect(anguloDaLuva(reta, "E")).toBe(-180);
    // Braço esticado para a esquerda: o punho aponta para a direita (para o ombro).
    const jab: Pose = { luvaE: [14, 122], luvaD: [136, 160], corpoY: 0, inclina: 0, achata: 1 };
    expect(anguloDaLuva(jab, "E")).toBe(-90);
  });

  it.each(EXERCICIOS)("$nome: a luva gira aos poucos, sem dar volta", (e) => {
    for (const lado of ["E", "D"] as const) {
      for (let i = 1; i < e.poses.length; i++) {
        const antes = anguloDaLuva(e.poses[i - 1].pose, lado);
        const depois = anguloDaLuva(e.poses[i].pose, lado);
        expect(Math.abs(depois - antes)).toBeLessThan(120);
      }
    }
  });
});

// Interpolação linear da opacidade (o SVG usa curva suave, mas os extremos são os mesmos).
function opacidadeEm(o: { tempos: number[]; valores: number[] }, t: number): number {
  for (let i = 1; i < o.tempos.length; i++) {
    if (t <= o.tempos[i]) {
      const f = (t - o.tempos[i - 1]) / (o.tempos[i] - o.tempos[i - 1] || 1);
      return o.valores[i - 1] + (o.valores[i] - o.valores[i - 1]) * f;
    }
  }
  return o.valores.at(-1) ?? 0;
}

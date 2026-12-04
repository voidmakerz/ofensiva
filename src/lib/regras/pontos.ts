import type { MembroHist } from "./grupo";
import { calcularOfensiva } from "./ofensiva";
import { domingoDa, type DataISO } from "./semana";

// Seção 4.7: treinar além da meta não dá ponto extra; semana pausada vale 0.
export function pontosDaSemana(feitos: number, meta: number, pausada: boolean): number {
  if (pausada || meta <= 0) return 0;
  return Math.round((Math.min(feitos, meta) / meta) * 100);
}

type SemanaPontuavel = { segunda: DataISO; meta: number; feitos: number; pausada: boolean };

// Ranking mensal: soma das semanas fechadas cujo domingo cai no mês ('YYYY-MM').
export function pontosDoMes(semanas: SemanaPontuavel[], mes: string): number {
  return semanas
    .filter((s) => domingoDa(s.segunda).slice(0, 7) === mes)
    .reduce((total, s) => total + pontosDaSemana(s.feitos, s.meta, s.pausada), 0);
}

// Pontos de uma pessoa: o mês de hoje (semanas fechadas) e a semana atual, à parte, como parcial.
// semana null = a semana atual não conta para ela (antes da rotina ou meta 0).
export function pontosDoMembro(hist: MembroHist, hoje: DataISO): { mes: number; semana: number | null } {
  const estado = calcularOfensiva({ ...hist, hoje });
  const atual = estado.atual;
  return {
    mes: pontosDoMes(estado.semanas, hoje.slice(0, 7)),
    semana: atual ? pontosDaSemana(atual.feitos, atual.meta, atual.pausada) : null,
  };
}

export type LinhaRanking = { id: string; nome: string; mes: number; semana: number | null };

// Mês primeiro, depois a parcial da semana; empate exato divide a posição (1, 2, 3, 3).
export function ordenarRanking(linhas: LinhaRanking[]): (LinhaRanking & { posicao: number })[] {
  const ordenadas = [...linhas].sort(
    (a, b) => b.mes - a.mes || (b.semana ?? 0) - (a.semana ?? 0) || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return ordenadas.map((l, i) => {
    let primeiro = i;
    while (
      primeiro > 0 &&
      ordenadas[primeiro - 1].mes === l.mes &&
      (ordenadas[primeiro - 1].semana ?? 0) === (l.semana ?? 0)
    ) {
      primeiro -= 1;
    }
    return { ...l, posicao: primeiro + 1 };
  });
}

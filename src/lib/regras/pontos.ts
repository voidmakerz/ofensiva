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

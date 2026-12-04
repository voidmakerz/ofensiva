import { PAUSAS_POR_ANO, podePausar } from "./ofensiva";
import { domingoDa, segundaDa, somarDias, type DataISO } from "./semana";

export type SemanaPausavel = { segunda: DataISO; rotulo: string; pausada: boolean; podePausar: boolean };

export type ResumoPausas = {
  semanas: SemanaPausavel[]; // esta semana e a próxima
  ano: string; // ano do domingo desta semana
  usadas: number;
  limite: number;
  doAno: DataISO[]; // segundas pausadas que contam para o ano, em ordem
};

// pausas: segundas das pausas ativas (não canceladas). Seção 4.5.
export function resumoPausas(pausas: DataISO[], hoje: DataISO): ResumoPausas {
  const ativas = new Set(pausas.map(segundaDa));
  const esta = segundaDa(hoje);
  const semanas = [
    { segunda: esta, rotulo: "Esta semana" },
    { segunda: somarDias(esta, 7), rotulo: "Próxima semana" },
  ].map((s) => ({ ...s, pausada: ativas.has(s.segunda), podePausar: podePausar([...ativas], s.segunda, hoje) }));
  const ano = domingoDa(esta).slice(0, 4);
  const doAno = [...ativas].filter((p) => domingoDa(p).slice(0, 4) === ano).sort();
  return { semanas, ano, usadas: doAno.length, limite: PAUSAS_POR_ANO, doAno };
}

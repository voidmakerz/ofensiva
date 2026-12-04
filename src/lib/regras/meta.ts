import { diaDaSemana, domingoDa, segundaDa, type DataISO } from "./semana";

// dias: 1 = segunda … 7 = domingo. Só a primeira rotina pode começar no meio da semana;
// as mudanças seguintes valem a partir de uma segunda-feira.
export type RotinaHist = { dias: number[]; valeAPartirDe: DataISO };

function primeiraData(rotinas: RotinaHist[]): DataISO | null {
  let menor: DataISO | null = null;
  for (const r of rotinas) if (menor === null || r.valeAPartirDe < menor) menor = r.valeAPartirDe;
  return menor;
}

export function primeiraSegunda(rotinas: RotinaHist[]): DataISO | null {
  const d = primeiraData(rotinas);
  return d ? segundaDa(d) : null;
}

// A rotina mais recente que já vale em algum dia da semana.
export function rotinaDaSemana(rotinas: RotinaHist[], segunda: DataISO): RotinaHist | null {
  const domingo = domingoDa(segunda);
  let escolhida: RotinaHist | null = null;
  for (const r of rotinas) {
    if (r.valeAPartirDe <= domingo && (!escolhida || r.valeAPartirDe > escolhida.valeAPartirDe)) {
      escolhida = r;
    }
  }
  return escolhida;
}

// Meta = nº de dias da rotina. Na primeira semana, só os dias do início até domingo:
// 0 dias ignora a semana (null); 1 dia vira meta 1.
export function metaDaSemana(
  rotinas: RotinaHist[],
  segunda: DataISO,
): { meta: number; inicio: DataISO } | null {
  const rotina = rotinaDaSemana(rotinas, segunda);
  const primeira = primeiraData(rotinas);
  if (!rotina || !primeira) return null;
  const inicio = primeira > segunda ? primeira : segunda;
  const desde = diaDaSemana(inicio);
  const meta = rotina.dias.filter((d) => d >= desde).length;
  return meta > 0 ? { meta, inicio } : null;
}

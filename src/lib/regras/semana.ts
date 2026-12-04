// Contas de calendário em datas 'YYYY-MM-DD' já no horário de São Paulo.
// Sem relógio: quem chama passa as datas. As contas usam UTC só como aritmética.
export type DataISO = string;

const DIA_MS = 86_400_000;

function paraUTC(d: DataISO): number {
  const [a, m, dia] = d.split("-").map(Number);
  return Date.UTC(a, m - 1, dia);
}

export function numeroDoDia(d: DataISO): number {
  return Math.round(paraUTC(d) / DIA_MS);
}

export function somarDias(d: DataISO, n: number): DataISO {
  return new Date(paraUTC(d) + n * DIA_MS).toISOString().slice(0, 10);
}

export function diasEntre(de: DataISO, ate: DataISO): number {
  return numeroDoDia(ate) - numeroDoDia(de);
}

// 1 = segunda … 7 = domingo.
export function diaDaSemana(d: DataISO): number {
  const w = new Date(paraUTC(d)).getUTCDay();
  return w === 0 ? 7 : w;
}

export function segundaDa(d: DataISO): DataISO {
  return somarDias(d, 1 - diaDaSemana(d));
}

export function domingoDa(d: DataISO): DataISO {
  return somarDias(segundaDa(d), 6);
}

export function semanasEntre(segundaA: DataISO, segundaB: DataISO): number {
  return Math.round(diasEntre(segundaA, segundaB) / 7);
}

// A semana já terminou, mas a janela de contestação (48h) do domingo vai até a terça seguinte.
export function semanaProvisoria(segunda: DataISO, hoje: DataISO): boolean {
  return hoje > domingoDa(segunda) && hoje <= somarDias(segunda, 8);
}

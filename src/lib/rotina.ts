export const DIAS_SEMANA = [
  { valor: 1, curto: "Seg" },
  { valor: 2, curto: "Ter" },
  { valor: 3, curto: "Qua" },
  { valor: 4, curto: "Qui" },
  { valor: 5, curto: "Sex" },
  { valor: 6, curto: "Sáb" },
  { valor: 7, curto: "Dom" },
] as const;

// Ordena, remove repetidos e exige de 2 a 6 dias, todos inteiros de 1 (seg) a 7 (dom).
export function validarDias(dias: number[]): number[] | null {
  if (!dias.every((d) => Number.isInteger(d) && d >= 1 && d <= 7)) return null;
  const unicos = [...new Set(dias)].sort((a, b) => a - b);
  return unicos.length >= 2 && unicos.length <= 6 ? unicos : null;
}

export function descreverDias(dias: number[]): string {
  const nomes = dias.map((d) => DIAS_SEMANA.find((x) => x.valor === d)?.curto ?? String(d));
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

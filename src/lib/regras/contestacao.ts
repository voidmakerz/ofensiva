// base = membros ativos no momento do check-in, sem contar o autor.
// O check-in deixa de valer quando MAIS da metade da base contesta. Base 0 (sozinho) sempre vale.
export function checkinValido(contestacoes: number, base: number): boolean {
  if (base <= 0) return true;
  return contestacoes * 2 <= base;
}

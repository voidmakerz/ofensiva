// base = membros ativos no momento do check-in, sem contar o autor.
// Quem aplica é o banco (checkins.anulado, na RPC contestar); esta é a regra de referência.
// O check-in deixa de valer quando MAIS da metade da base contesta. Base 0 (sozinho) sempre vale.
export function checkinValido(contestacoes: number, base: number): boolean {
  if (base <= 0) return true;
  return contestacoes * 2 <= base;
}

export const PRAZO_CONTESTACAO_MS = 48 * 60 * 60 * 1000;

// Espelha as checagens da RPC contestar (o banco continua sendo quem decide).
// minhaEntrada: entrou_em da minha participação ativa no grupo (null = não estou no grupo).
export function podeContestar({
  meu,
  criadoEm,
  minhaEntrada,
  jaContestei,
  agora,
}: {
  meu: boolean;
  criadoEm: string;
  minhaEntrada: string | null;
  jaContestei: boolean;
  agora: Date;
}): boolean {
  if (meu || jaContestei || minhaEntrada === null) return false;
  const criado = Date.parse(criadoEm);
  if (Date.parse(minhaEntrada) > criado) return false;
  return agora.getTime() <= criado + PRAZO_CONTESTACAO_MS;
}

// Sem imports de servidor: usado também por componentes de cliente.
export const MODALIDADES = [
  { valor: "musculacao", rotulo: "Musculação" },
  { valor: "boxe", rotulo: "Boxe" },
  { valor: "outra", rotulo: "Outra" },
] as const;

export type Modalidade = (typeof MODALIDADES)[number]["valor"];

export function modalidadeValida(s: string): s is Modalidade {
  return MODALIDADES.some((m) => m.valor === s);
}

const REGEX_FOTO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/i;

// O caminho da foto precisa ser {userId}/{uuid}.jpg: nunca confiar no que vem do cliente.
export function fotoPathValido(path: string, userId: string): boolean {
  if (!path.startsWith(`${userId}/`)) return false;
  return REGEX_FOTO.test(path.slice(userId.length + 1));
}

// Sem imports de servidor: usado também por componentes de cliente.
const REGEX_UUID_JPG = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/i;

export const MAX_COMENTARIO = 280;

export function caminhoFotoCheckin(groupId: string, userId: string, uuid: string): string {
  return `${groupId}/${userId}/${uuid}.jpg`;
}

// O caminho precisa ser {grupo}/{usuário}/{uuid}.jpg: nunca confiar no que vem do cliente.
export function fotoCheckinValida(path: string, groupId: string, userId: string): boolean {
  const prefixo = `${groupId}/${userId}/`;
  if (!path.startsWith(prefixo)) return false;
  return REGEX_UUID_JPG.test(path.slice(prefixo.length));
}

// Aparado; vazio vira { valor: null }; acima de 280 caracteres é inválido (null).
export function validarComentario(s: string): { valor: string | null } | null {
  const t = s.trim();
  if (t.length > MAX_COMENTARIO) return null;
  return { valor: t === "" ? null : t };
}

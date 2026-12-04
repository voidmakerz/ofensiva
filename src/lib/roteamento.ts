export type EstadoAcesso = { logado: boolean; temPerfil: boolean; temGrupo: boolean };

function livreDeGrupo(caminho: string): boolean {
  const p = caminho.split(/[?#]/)[0];
  return p === "/grupo" || p === "/convite" || p.startsWith("/convite/");
}

export function destinoObrigatorio(estado: EstadoAcesso, caminho: string): string | null {
  const proximo = encodeURIComponent(caminho);
  if (!estado.logado) return `/entrar?proximo=${proximo}`;
  if (!estado.temPerfil) return `/boas-vindas?proximo=${proximo}`;
  if (!estado.temGrupo && !livreDeGrupo(caminho)) return "/grupo";
  return null;
}

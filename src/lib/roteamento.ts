export type EstadoAcesso = {
  logado: boolean;
  temPerfil: boolean;
  temGrupo: boolean;
  temRotina: boolean;
};

function livreDeGrupo(caminho: string): boolean {
  const p = caminho.split(/[?#]/)[0];
  return p === "/grupo" || p === "/convite" || p.startsWith("/convite/");
}

// Rotas que a pessoa pode abrir mesmo sem rotina definida.
function livreDeRotina(caminho: string): boolean {
  const p = caminho.split(/[?#]/)[0];
  return p === "/rotina" || p === "/perfil" || livreDeGrupo(caminho);
}

export function destinoObrigatorio(estado: EstadoAcesso, caminho: string): string | null {
  const proximo = encodeURIComponent(caminho);
  if (!estado.logado) return `/entrar?proximo=${proximo}`;
  if (!estado.temPerfil) return `/boas-vindas?proximo=${proximo}`;
  if (!estado.temGrupo && !livreDeGrupo(caminho)) return "/grupo";
  if (!estado.temRotina && !livreDeRotina(caminho)) return `/rotina?proximo=${proximo}`;
  return null;
}

// Para onde uma action deve redirecionar: o próprio caminho ou a etapa que falta.
// As actions já mandam para o destino final para o cliente nunca navegar até uma rota
// que redireciona durante a renderização. Com cacheComponents, o Next guarda a rota
// anterior num <Activity> oculto, junto com o estado do RedirectBoundary. Ao voltar a
// ela, o redirecionamento antigo é refeito (por exemplo, "/" mandava de novo para
// /boas-vindas depois de salvar o perfil).
export function destinoFinal(estado: EstadoAcesso, caminho: string): string {
  return destinoObrigatorio(estado, caminho) ?? caminho;
}

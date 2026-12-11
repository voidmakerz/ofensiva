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

// Páginas que chamam exigirAcesso. Só olha o pathname (sem query ou hash).
const ROTAS_COM_GUARDA = new Set(["/", "/checkin", "/feed", "/grupo", "/perfil", "/ranking", "/recompensas", "/rotina"]);

export function rotaComGuarda(caminho: string): boolean {
  const p = caminho.split(/[?#]/)[0];
  return ROTAS_COM_GUARDA.has(p) || p.startsWith("/convite/") || p.startsWith("/membro/");
}

// Decisão do proxy: destino do redirect ou null para deixar a requisição seguir.
// Só GET/HEAD: um POST de server action nunca é redirecionado aqui.
export function destinoNoProxy(metodo: string, caminho: string, estado: EstadoAcesso): string | null {
  if (metodo !== "GET" && metodo !== "HEAD") return null;
  const p = caminho.split(/[?#]/)[0];
  if (!rotaComGuarda(p)) return null;
  return destinoObrigatorio(estado, p);
}

// Para onde uma action deve redirecionar: o próprio caminho ou a etapa que falta.
// A guarda principal agora fica no proxy (destinoNoProxy), que redireciona na requisição.
// Antes, o redirect() lançado na renderização ficava no RedirectBoundary da rota. Com
// cacheComponents, o Next guarda a rota anterior num <Activity> oculto junto com esse
// estado e, ao voltar a ela, refazia o redirecionamento antigo. As páginas continuam
// chamando exigirAcesso como defesa, e as actions seguem usando destinoAposAcao para
// redirecionar direto ao destino final.
export function destinoFinal(estado: EstadoAcesso, caminho: string): string {
  return destinoObrigatorio(estado, caminho) ?? caminho;
}

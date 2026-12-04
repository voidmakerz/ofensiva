const PADRAO = "Algo deu errado. Tente de novo.";
const AGUARDE = "Aguarde um minuto antes de pedir outro código.";

const MENSAGENS: Record<string, string> = {
  nao_autenticado: "Entre na sua conta para continuar.",
  perfil_incompleto: "Complete seu perfil para continuar.",
  ja_tem_grupo: "Você já participa de um grupo.",
  codigo_invalido: "Código inválido. Confira e tente de novo.",
  sem_grupo: "Você ainda não participa de um grupo.",
  nao_admin: "Só o admin do grupo pode fazer isso.",
  transfira_admin: "Antes de sair, passe o cargo de admin para outra pessoa.",
  membro_invalido: "Essa pessoa não é membro do grupo.",
  nome_invalido: "O nome deve ter de 1 a 40 caracteres.",
  rotina_invalida: "Escolha de 2 a 6 dias de treino.",
};

// Códigos do Supabase Auth para limite de envio/requisições (HTTP 429).
const LIMITE = new Set(["over_email_send_rate_limit", "over_request_rate_limit"]);

export function mensagemDeErro(e: unknown): string {
  if (typeof e !== "object" || e === null) return PADRAO;
  const { status, code, message } = e as { status?: unknown; code?: unknown; message?: unknown };
  if (status === 429 || (typeof code === "string" && LIMITE.has(code))) return AGUARDE;
  if (typeof message === "string" && Object.hasOwn(MENSAGENS, message)) return MENSAGENS[message];
  return PADRAO;
}

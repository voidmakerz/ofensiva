const PADRAO = "Algo deu errado. Tente de novo.";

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
};

export function mensagemDeErro(e: unknown): string {
  if (typeof e === "object" && e !== null && "message" in e) {
    const codigo = (e as { message: unknown }).message;
    if (typeof codigo === "string" && Object.hasOwn(MENSAGENS, codigo)) return MENSAGENS[codigo];
  }
  return PADRAO;
}

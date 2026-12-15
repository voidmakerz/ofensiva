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
  sem_rotina: "Defina sua rotina de treino primeiro.",
  ja_fez_checkin: "Você já fez check-in hoje.",
  foto_invalida: "Não foi possível usar essa foto. Tente de novo.",
  modalidade_invalida: "Escolha uma modalidade.",
  comentario_invalido: "O comentário pode ter até 280 caracteres.",
  checkin_invalido: "Esse check-in não está mais disponível.",
  dia_bloqueado: "Seu check-in de hoje foi contestado e apagado. Amanhã você faz outro.",
  checkin_proprio: "Você não pode reagir ao próprio check-in.",
  emoji_invalido: "Reação inválida.",
  proprio_checkin: "Você não pode contestar o próprio check-in.",
  nao_pode_contestar: "Só quem já era do grupo na hora do check-in pode contestar.",
  prazo_encerrado: "O prazo de 48 horas para contestar acabou.",
  ja_contestou: "Você já contestou esse check-in.",
  validar_proprio: "Você não pode validar o próprio check-in.",
  validar_prazo_encerrado: "O prazo de 48 horas para validar acabou.",
  nao_pode_validar: "Só quem já era do grupo na hora do check-in pode validar.",
  ja_validou: "Você já validou esse check-in.",
  checkin_anulado: "Esse check-in já foi contestado pelo grupo.",
  semana_invalida: "Semana inválida.",
  semana_passada: "Não dá para pausar uma semana que já passou.",
  ja_pausada: "Essa semana já está pausada.",
  limite_pausas: "Você já usou as 4 pausas deste ano.",
  nao_pode_cancelar: "Essa pausa não pode mais ser cancelada.",
  recompensa_invalida: "Descreva a recompensa (até 80 caracteres) e escolha de 1 a 520 semanas.",
  recompensa_nao_liberada: "Essa recompensa ainda não foi liberada.",
  ja_cumprida: "Essa recompensa já foi marcada como cumprida.",
  limite_recompensas: "Você chegou ao limite de 50 recompensas. Apague alguma para cadastrar outra.",
  ja_pediu_forca: "Seu pedido de força ainda está ativo.",
  pedido_invalido: "Esse pedido não está mais disponível.",
  proprio_pedido: "Você não pode responder ao próprio pedido.",
  pedido_expirado: "Esse pedido de força já expirou.",
  resposta_invalida: "Escreva uma mensagem de até 140 caracteres.",
  limite_respostas: "Você já mandou 3 mensagens para esse pedido.",
  inscricao_invalida: "Este navegador não pode receber notificações do Ofensiva.",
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

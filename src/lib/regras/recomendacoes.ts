import type { Modalidade } from "@/lib/modalidades";
import { numeroDoDia, type DataISO } from "./semana";

// Conteúdo fixo (seção 4.10): textos gerais, sem IA e sem prescrição médica.
const TREINO_MINIMO: Record<Modalidade, string> = {
  musculacao: "Treino mínimo: 3 exercícios (agachamento, flexão e remada), 2 séries de cada. Uns 20 minutos já contam.",
  boxe: "Treino mínimo: 3 rounds de 3 minutos de sombra, com 1 minuto de descanso, e 2 séries de pular corda.",
  outra: "Treino mínimo: 20 minutos da sua modalidade em ritmo leve. O importante é aparecer.",
};

export const DICAS_DESCANSO = [
  "Descanso ativo: 10 minutos de alongamento leve ajudam o corpo a se recuperar.",
  "Descanso ativo: uma caminhada de 20 a 30 minutos, sem pressa, mantém o corpo em movimento.",
  "Descanso também é treino: tente dormir bem hoje, o músculo se recupera no sono.",
  "Beba água ao longo do dia. Hidratação ajuda na recuperação.",
  "Descanso ativo: alguns minutos de mobilidade para quadril, ombros e coluna.",
] as const;

export const COMEMORACOES = [
  "Meta da semana cumprida! 🎉 Agora aproveite: o descanso faz parte do treino.",
  "Semana fechada com a meta batida! 💪 Recupere bem para a próxima.",
  "Você cumpriu o que se propôs. 🔥 Descansar também conta.",
] as const;

export function treinoMinimo(modalidade: Modalidade): string {
  return TREINO_MINIMO[modalidade];
}

export type Recomendacao = { tipo: "comemoracao" | "treino" | "descanso"; titulo: string; texto: string };

// Mesmo texto o dia inteiro; muda no dia seguinte.
function doDia<T>(lista: readonly T[], hoje: DataISO): T {
  return lista[numeroDoDia(hoje) % lista.length];
}

// Ordem: meta cumprida → dia de rotina sem check-in (semana não pausada) → descanso ativo.
export function recomendacaoDoDia(e: {
  hoje: DataISO;
  diaDeRotina: boolean;
  treinouHoje: boolean;
  metaCumprida: boolean;
  semanaPausada: boolean;
  modalidade: Modalidade;
}): Recomendacao {
  if (e.metaCumprida) {
    return { tipo: "comemoracao", titulo: "Hora de recuperar", texto: doDia(COMEMORACOES, e.hoje) };
  }
  if (e.diaDeRotina && !e.treinouHoje && !e.semanaPausada) {
    return {
      tipo: "treino",
      titulo: "Hoje é dia de treino",
      texto: `Sem tempo ou sem ânimo? ${treinoMinimo(e.modalidade)}`,
    };
  }
  return { tipo: "descanso", titulo: "Dica do dia", texto: doDia(DICAS_DESCANSO, e.hoje) };
}

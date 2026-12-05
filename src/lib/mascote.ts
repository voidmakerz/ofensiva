// O que o Jab diz na tela inicial: o humor e a frase saem da situação da semana.
// Função pura (sem relógio): quem chama passa a data de hoje.
import { plural } from "./plural";
import type { EstadoOfensiva } from "./regras/ofensiva";
import { diasEntre, domingoDa, numeroDoDia, type DataISO } from "./regras/semana";

export type Humor = "feliz" | "guarda" | "comemorando" | "preocupado" | "escudo" | "triste" | "dormindo";

export type Fala = { humor: Humor; texto: string };

export type EntradaFala = {
  nome: string;
  hoje: DataISO;
  treinouHoje: boolean;
  diaDeRotina: boolean;
  individual: EstadoOfensiva;
};

// Mesma frase o dia inteiro; muda no dia seguinte.
function doDia(opcoes: readonly string[], hoje: DataISO): string {
  return opcoes[numeroDoDia(hoje) % opcoes.length];
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] || "campeão";
}

// Perdeu a ofensiva na semana que acabou de fechar (havia algo a perder).
function perdeuAOfensiva(e: EstadoOfensiva): boolean {
  const ultima = e.ultimaFechada;
  if (!ultima || ultima.cumprida || ultima.pausada || ultima.usouEscudo || ultima.ofensiva > 0) return false;
  const anterior = e.semanas.at(-2);
  return (anterior?.ofensiva ?? 0) > 0;
}

export function falaDoJab({ nome, hoje, treinouHoje, diaDeRotina, individual }: EntradaFala): Fala {
  const quem = primeiroNome(nome);
  const atual = individual.atual;

  if (!atual) {
    return {
      humor: "guarda",
      texto: "Sua semana começa a contar na segunda. Já dá pra ir aquecendo!",
    };
  }

  if (atual.pausada) {
    return {
      humor: "dormindo",
      texto: "Semana pausada. Descansa tranquilo: sua ofensiva fica guardada aqui no casco.",
    };
  }

  if (atual.cumprida) {
    return {
      humor: "comemorando",
      texto: doDia(
        [
          `Meta da semana batida, ${quem}! Agora é recuperar e voltar mais forte.`,
          `É campeão! Semana fechada, ${quem}. Descansar também é treino.`,
          `Nocaute na semana, ${quem}! Se quiser treinar mais, vale pelo prazer.`,
        ],
        hoje,
      ),
    };
  }

  const faltam = atual.meta - atual.feitos;
  const faltamTexto = plural(faltam, "treino", "treinos");

  if (treinouHoje) {
    return {
      humor: "feliz",
      texto: doDia(
        [
          `Treino de hoje feito! Agora ${faltam === 1 ? "falta" : "faltam"} ${faltamTexto} pra fechar a semana.`,
          `Boa, ${quem}! Mais um round vencido. ${faltam === 1 ? "Falta" : "Faltam"} ${faltamTexto} na semana.`,
        ],
        hoje,
      ),
    };
  }

  // Começo de semana: conta o que aconteceu na que fechou.
  if (atual.feitos === 0 && individual.ultimaFechada?.usouEscudo) {
    return {
      humor: "escudo",
      texto: "A semana passada não fechou, mas meu casco segurou sua ofensiva! Bora recuperar o ritmo.",
    };
  }
  if (atual.feitos === 0 && perdeuAOfensiva(individual)) {
    return {
      humor: "triste",
      texto: `A ofensiva caiu, ${quem}. Faz parte! Todo campeão levanta: um treino hoje já recomeça a contagem.`,
    };
  }

  const diasRestantes = diasEntre(hoje, domingoDa(hoje)) + 1;
  if (faltam > diasRestantes) {
    const consolo =
      individual.escudos > 0 && individual.ofensiva > 0
        ? " Seu escudo vai segurar a ofensiva."
        : " Treinar ainda vale pra cabeça e pro corpo.";
    return {
      humor: "preocupado",
      texto: `Essa semana não fecha mais. Respira: a próxima é uma nova luta.${consolo}`,
    };
  }
  if (faltam === diasRestantes) {
    return {
      humor: "preocupado",
      texto: `${faltam === 1 ? "Falta" : "Faltam"} ${faltamTexto} e ${diasRestantes === 1 ? "só resta hoje" : `restam ${diasRestantes} dias`}. Sem treino hoje, a meta escapa!`,
    };
  }

  if (diaDeRotina) {
    return {
      humor: "guarda",
      texto: doDia(
        [
          `Hoje é dia de treino, ${quem}! ${faltam === 1 ? "Falta" : "Faltam"} ${faltamTexto} pra fechar a semana.`,
          `Luvas calçadas? Hoje é dia de treino. ${faltam === 1 ? "Falta" : "Faltam"} ${faltamTexto} na semana.`,
        ],
        hoje,
      ),
    };
  }

  return {
    humor: "feliz",
    texto: `E aí, ${quem}! ${faltam === 1 ? "Falta" : "Faltam"} ${faltamTexto} na semana. Qualquer dia conta, até hoje.`,
  };
}

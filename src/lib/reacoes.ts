// Sem imports de servidor: usado também por componentes de cliente.
export const EMOJIS = ["🔥", "💪", "👏", "🥊", "❤️"] as const;

export type Emoji = (typeof EMOJIS)[number];

export function emojiValido(s: string): s is Emoji {
  return (EMOJIS as readonly string[]).includes(s);
}

export type ResumoReacao = { emoji: Emoji; total: number; minha: boolean };

// Sempre devolve os 5 emojis, na ordem de EMOJIS; emoji fora da lista é ignorado.
export function resumirReacoes(
  reacoes: { emoji: string; user_id: string }[],
  meuId: string,
): ResumoReacao[] {
  return EMOJIS.map((emoji) => {
    const doEmoji = reacoes.filter((r) => r.emoji === emoji);
    return {
      emoji,
      total: doEmoji.length,
      minha: doEmoji.some((r) => r.user_id === meuId),
    };
  });
}

const NOMES: Record<Emoji, string> = {
  "🔥": "Fogo",
  "💪": "Força",
  "👏": "Aplausos",
  "🥊": "Luva de boxe",
  "❤️": "Coração",
};

// Texto do aria-label: o leitor de tela não lê bem o emoji sozinho.
export function rotuloReacao(emoji: Emoji, total: number): string {
  const qtd = total === 0 ? "nenhuma reação" : `${total} ${total === 1 ? "reação" : "reações"}`;
  return `${NOMES[emoji]}: ${qtd}`;
}

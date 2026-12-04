import { describe, expect, it } from "vitest";
import { EMOJIS, rotuloReacao, resumirReacoes } from "./reacoes";

describe("resumirReacoes", () => {
  it("conta por emoji, marca as minhas e mantém a ordem de EMOJIS", () => {
    const r = resumirReacoes(
      [
        { emoji: "🔥", user_id: "a" },
        { emoji: "🔥", user_id: "b" },
        { emoji: "💪", user_id: "a" },
      ],
      "a",
    );
    expect(r.map((x) => x.emoji)).toEqual([...EMOJIS]);
    expect(r[0]).toEqual({ emoji: "🔥", total: 2, minha: true });
    expect(r[1]).toEqual({ emoji: "💪", total: 1, minha: true });
    for (const x of r.slice(2)) expect(x).toMatchObject({ total: 0, minha: false });
  });

  it("ignora emoji fora da lista", () => {
    const r = resumirReacoes([{ emoji: "💩", user_id: "a" }], "a");
    expect(r).toHaveLength(5);
    expect(r.every((x) => x.total === 0 && !x.minha)).toBe(true);
  });
});

describe("rotuloReacao", () => {
  it("descreve o emoji e o total para leitores de tela", () => {
    expect(rotuloReacao("🔥", 0)).toBe("Fogo: nenhuma reação");
    expect(rotuloReacao("💪", 1)).toBe("Força: 1 reação");
    expect(rotuloReacao("🥊", 3)).toBe("Luva de boxe: 3 reações");
  });

  it("todo emoji tem nome", () => {
    for (const e of EMOJIS) expect(rotuloReacao(e, 2)).not.toMatch(/^undefined/);
  });
});

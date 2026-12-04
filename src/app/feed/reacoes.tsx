"use client";

import { startTransition, useOptimistic, useState } from "react";
import type { ResumoReacao } from "@/lib/reacoes";
import { alternarReacao } from "./acoes";

export function Reacoes({
  checkinId,
  reacoes,
  meu,
}: {
  checkinId: string;
  reacoes: ResumoReacao[];
  meu: boolean;
}) {
  const [otimista, alternarOtimista] = useOptimistic(reacoes, (estado, emoji: string) =>
    estado.map((r) =>
      r.emoji === emoji
        ? { ...r, minha: !r.minha, total: r.total + (r.minha ? -1 : 1) }
        : r,
    ),
  );
  const [erro, setErro] = useState<string | null>(null);

  // Nos meus check-ins: só os totais, sem ação.
  if (meu) {
    return (
      <ul className="flex flex-wrap gap-2 text-sm text-neutral-300">
        {reacoes
          .filter((r) => r.total > 0)
          .map((r) => (
            <li key={r.emoji}>
              {r.emoji} {r.total}
            </li>
          ))}
      </ul>
    );
  }

  function reagir(emoji: string) {
    setErro(null);
    startTransition(async () => {
      alternarOtimista(emoji);
      const resultado = await alternarReacao(checkinId, emoji);
      if (resultado.erro) {
        setErro(resultado.erro);
        setTimeout(() => setErro(null), 4000);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        {otimista.map((r) => (
          <button
            key={r.emoji}
            type="button"
            aria-pressed={r.minha}
            onClick={() => reagir(r.emoji)}
            className={`rounded-full border px-3 py-1 text-sm ${
              r.minha
                ? "border-neutral-100 bg-neutral-100 text-neutral-950"
                : "border-neutral-700 text-neutral-200"
            }`}
          >
            {r.emoji} {r.total}
          </button>
        ))}
      </div>
      {erro && (
        <p role="alert" className="text-sm text-red-400">
          {erro}
        </p>
      )}
    </div>
  );
}

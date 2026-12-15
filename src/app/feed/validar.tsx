"use client";

import { useState, useTransition } from "react";
import { Icone } from "@/components/Icone";
import { validarCheckin } from "./acoes";

// "Vale!": o colega confirma que a foto é de treino. Uma validação basta para a foto suspeita contar.
export function Validar({ checkinId, validei, pode }: { checkinId: string; validei: boolean; pode: boolean }) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  if (validei) {
    return (
      <p role="status" className="flex items-center gap-1 text-xs font-bold text-verde">
        <Icone nome="check" className="h-4 w-4" />
        Você validou este check-in.
      </p>
    );
  }
  if (!pode) return null;

  function validar() {
    setErro(null);
    startTransition(async () => {
      const r = await validarCheckin(checkinId);
      if (r.erro) setErro(r.erro);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={validar}
        disabled={pendente}
        className="botao-secundario self-start border-verde/50 px-4 py-2 text-sm text-verde disabled:opacity-50"
      >
        <Icone nome="check" className="h-4 w-4" />
        {pendente ? "Validando..." : "Vale! É treino"}
      </button>
      {erro && (
        <p role="alert" className="mensagem-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

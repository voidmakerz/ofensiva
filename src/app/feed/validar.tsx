"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Icone } from "@/components/Icone";
import { validarCheckin } from "./acoes";

// "Vale!": o colega confirma que a foto é de treino. Uma validação basta para a foto suspeita contar.
export function Validar({
  checkinId,
  autor,
  validei,
  pode,
}: {
  checkinId: string;
  autor: string;
  validei: boolean;
  pode: boolean;
}) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();
  const [acabeiDeValidar, setAcabeiDeValidar] = useState(false);
  const confirmacao = useRef<HTMLParagraphElement>(null);

  // O botão some ao validar: o foco vai para a confirmação em vez de cair no início da página.
  useEffect(() => {
    if (validei && acabeiDeValidar) confirmacao.current?.focus();
  }, [validei, acabeiDeValidar]);

  if (validei) {
    return (
      <p
        ref={confirmacao}
        tabIndex={-1}
        className="flex items-center gap-1 text-xs font-bold text-verde outline-none"
      >
        <Icone nome="check" className="h-4 w-4" />
        Você validou este check-in.
      </p>
    );
  }
  if (!pode) return null;

  function validar() {
    if (pendente) return;
    setErro(null);
    startTransition(async () => {
      const r = await validarCheckin(checkinId);
      if (r.erro) setErro(r.erro);
      else setAcabeiDeValidar(true);
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={validar}
        aria-disabled={pendente}
        aria-label={pendente ? "Validando..." : `Vale! É treino, check-in de ${autor}`}
        className="botao-secundario min-h-11 self-start border-verde/50 px-4 py-2.5 text-sm text-verde aria-disabled:opacity-50"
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

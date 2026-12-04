"use client";

import { useActionState, useState } from "react";
import { MAX_RESPOSTA } from "@/lib/forca";
import { responderForca, type EstadoAcao } from "./acoes-forca";

export function ResponderForca({ pedidoId, nome }: { pedidoId: string; nome: string }) {
  const [texto, setTexto] = useState("");
  const [estado, enviar, enviando] = useActionState(async (anterior: EstadoAcao, dados: FormData) => {
    const novo = await responderForca(anterior, dados);
    if (!novo.erro) setTexto("");
    return novo;
  }, { erro: null });

  return (
    <form action={enviar} className="flex flex-col gap-2">
      <input type="hidden" name="pedidoId" value={pedidoId} />
      <label className="sr-only" htmlFor={`resposta-${pedidoId}`}>
        Mensagem para {nome}
      </label>
      <textarea
        id={`resposta-${pedidoId}`}
        name="texto"
        required
        maxLength={MAX_RESPOSTA}
        rows={2}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={`Manda uma força para ${nome}`}
        className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs text-neutral-400">
          {texto.length}/{MAX_RESPOSTA}
        </span>
        <button
          type="submit"
          disabled={enviando || texto.trim().length === 0}
          className="rounded-full bg-neutral-100 px-4 py-1.5 text-sm font-medium text-neutral-950 disabled:opacity-50"
        >
          {enviando ? "Enviando..." : "Enviar"}
        </button>
      </div>
      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
    </form>
  );
}

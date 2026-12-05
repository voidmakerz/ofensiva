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
        className="campo text-base"
      />
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-apoio">
          {texto.length}/{MAX_RESPOSTA}
        </span>
        <button
          type="submit"
          disabled={enviando || texto.trim().length === 0}
          className="rounded-xl bg-brasa px-4 py-2 text-sm font-extrabold text-tinta disabled:opacity-50"
        >
          {enviando ? "Enviando..." : "Enviar força"}
        </button>
      </div>
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
    </form>
  );
}

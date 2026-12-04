"use client";

import { useState, useSyncExternalStore } from "react";

const semAssinatura = () => () => {};

export function CompartilharConvite({
  codigo,
  codigoFormatado,
}: {
  codigo: string;
  codigoFormatado: string;
}) {
  const [aviso, setAviso] = useState<string | null>(null);
  // navigator.share só existe no navegador. No servidor e na hidratação vale false (mesmo HTML
  // dos dois lados); depois da hidratação o React troca para o valor do navegador.
  const podeCompartilhar = useSyncExternalStore(
    semAssinatura,
    () => typeof navigator.share === "function",
    () => false,
  );

  const link = () => `${window.location.origin}/convite/${codigo}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link());
      setAviso("Link copiado!");
    } catch {
      setAviso(`Não foi possível copiar. Envie este link: ${link()}`);
    }
  }

  async function compartilhar() {
    try {
      await navigator.share({
        title: "Ofensiva",
        text: "Entre no meu grupo no Ofensiva",
        url: link(),
      });
    } catch {
      // Cancelar o compartilhamento não é erro.
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-3xl font-semibold tracking-widest">
        {codigoFormatado}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={copiar}
          className="flex-1 rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950"
        >
          Copiar link
        </button>
        {podeCompartilhar && (
          <button
            type="button"
            onClick={compartilhar}
            className="flex-1 rounded-lg border border-neutral-700 px-4 py-3 font-semibold"
          >
            Compartilhar
          </button>
        )}
      </div>
      {aviso && (
        <p role="status" className="text-sm break-all text-neutral-300">
          {aviso}
        </p>
      )}
    </div>
  );
}

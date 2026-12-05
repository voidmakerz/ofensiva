"use client";

import { useState, useSyncExternalStore } from "react";
import { Icone } from "@/components/Icone";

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
      <p className="text-sm font-semibold text-apoio">Mande o link para quem vai treinar com você. Ou passe o código:</p>
      <p className="rounded-2xl bg-superficie-2 py-3 text-center font-titulo text-3xl font-extrabold tracking-[0.2em] text-amarelo">
        {codigoFormatado}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={copiar}
          className="botao-principal flex-1 py-3 text-base"
        >
          <Icone nome="link" className="h-5 w-5" />
          Copiar link
        </button>
        {podeCompartilhar && (
          <button
            type="button"
            onClick={compartilhar}
            className="botao-secundario flex-1"
          >
            Compartilhar
          </button>
        )}
      </div>
      {aviso && (
        <p role="status" className="text-sm font-bold break-all text-verde">
          {aviso}
        </p>
      )}
    </div>
  );
}

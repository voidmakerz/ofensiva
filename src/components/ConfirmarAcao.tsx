"use client";

import { useActionState, useState } from "react";

type Estado = { erro: string | null };

type Props = {
  rotulo: string;
  pergunta: string;
  rotuloConfirmar: string;
  acao: (anterior: Estado, formData: FormData) => Promise<Estado>;
  campos?: Record<string, string>;
  perigo?: boolean;
  className?: string;
};

// Botão que pede "tem certeza?" antes de executar a server action.
export function ConfirmarAcao({
  rotulo,
  pergunta,
  rotuloConfirmar,
  acao,
  campos,
  perigo,
  className,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const [estado, enviar, enviando] = useActionState(
    async (anterior: Estado, formData: FormData) => {
      const novo = await acao(anterior, formData);
      if (!novo.erro) setAberto(false);
      return novo;
    },
    { erro: null } as Estado,
  );

  if (!aberto) {
    return (
      <div className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setAberto(true)}
          className={
            className ??
            "rounded-lg border border-neutral-700 px-3 py-2 text-sm text-neutral-200"
          }
        >
          {rotulo}
        </button>
        {estado.erro && (
          <p role="alert" className="text-sm text-red-400">
            {estado.erro}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      action={enviar}
      role="alertdialog"
      aria-label={pergunta}
      className="flex flex-col gap-3 rounded-lg border border-neutral-700 bg-neutral-900 p-3"
    >
      {Object.entries(campos ?? {}).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}
      <p className="text-sm text-neutral-200">{pergunta}</p>
      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-50 ${
            perigo
              ? "bg-red-500 text-neutral-950"
              : "bg-neutral-100 text-neutral-950"
          }`}
        >
          {enviando ? "Aguarde..." : rotuloConfirmar}
        </button>
        <button
          type="button"
          disabled={enviando}
          onClick={() => setAberto(false)}
          className="flex-1 rounded-lg border border-neutral-700 px-3 py-2 text-sm text-neutral-200"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

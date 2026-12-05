"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Icone, type NomeIcone } from "./Icone";

type Estado = { erro: string | null };

type Props = {
  rotulo: string;
  pergunta: string;
  rotuloConfirmar: string;
  acao: (anterior: Estado, formData: FormData) => Promise<Estado>;
  campos?: Record<string, string>;
  perigo?: boolean;
  className?: string;
  icone?: NomeIcone;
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
  icone,
}: Props) {
  const [aberto, setAberto] = useState(false);
  const idPergunta = useId();
  const gatilho = useRef<HTMLButtonElement>(null);
  const cancelar = useRef<HTMLButtonElement>(null);
  const jaAbriu = useRef(false);

  // O botão some ao abrir e a confirmação some ao fechar: sem isto o foco cairia no <body>.
  // Ao abrir, foca "Cancelar" (o caminho seguro); ao fechar, volta para o botão de origem.
  useEffect(() => {
    if (aberto) {
      jaAbriu.current = true;
      cancelar.current?.focus();
    } else if (jaAbriu.current) {
      gatilho.current?.focus();
    }
  }, [aberto]);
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
          ref={gatilho}
          type="button"
          onClick={() => setAberto(true)}
          className={className ?? (perigo ? "botao-perigo py-2.5 text-sm" : "botao-secundario py-2.5 text-sm")}
        >
          {icone && <Icone nome={icone} className="h-5 w-5" />}
          {rotulo}
        </button>
        {estado.erro && (
          <p role="alert" className="mensagem-erro">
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
      aria-labelledby={idPergunta}
      // col-span-full: dentro de uma grade de botões lado a lado, a confirmação ocupa a linha toda.
      className={`col-span-full flex flex-col gap-3 rounded-2xl border-2 bg-superficie-2 p-3.5 ${perigo ? "border-perigo/40" : "border-borda"}`}
    >
      {Object.entries(campos ?? {}).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}
      <p id={idPergunta} className="text-sm font-semibold">
        {pergunta}
      </p>
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={enviando}
          className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-extrabold disabled:opacity-50 ${
            perigo ? "bg-perigo text-[#2a0b08]" : "bg-brasa text-tinta"
          }`}
        >
          {enviando ? "Aguarde..." : rotuloConfirmar}
        </button>
        <button
          ref={cancelar}
          type="button"
          disabled={enviando}
          onClick={() => setAberto(false)}
          className="flex-1 rounded-xl border-2 border-borda px-3 py-2.5 text-sm font-extrabold"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

"use client";

import { useActionState, useState } from "react";
import { renomearGrupo, type EstadoAcao } from "./acoes";

type Estado = EstadoAcao & { salvo?: boolean };

// Só o admin vê este formulário (o banco confere de novo em renomear_grupo).
export function NomeDoGrupo({ nomeAtual }: { nomeAtual: string }) {
  const [nome, setNome] = useState(nomeAtual);
  const [estado, enviar, enviando] = useActionState(async (anterior: Estado, formData: FormData) => {
    const r = await renomearGrupo(anterior, formData);
    return { ...r, salvo: !r.erro };
  }, { erro: null } as Estado);
  const igual = nome.trim() === nomeAtual;

  return (
    <form action={enviar} className="flex flex-col gap-2">
      <label htmlFor="nome-grupo" className="rotulo">
        Nome do grupo
      </label>
      <div className="flex gap-2">
        <input
          id="nome-grupo"
          name="nome"
          required
          maxLength={40}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className="campo min-w-0 flex-1 text-base"
        />
        <button
          type="submit"
          disabled={enviando || igual || nome.trim() === ""}
          className="rounded-xl bg-brasa px-4 text-sm font-extrabold text-tinta disabled:opacity-50"
        >
          {enviando ? "Salvando..." : "Salvar"}
        </button>
      </div>
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <p role="status" className="text-sm font-semibold text-verde">
        {estado.salvo && igual ? "Nome do grupo atualizado." : ""}
      </p>
    </form>
  );
}

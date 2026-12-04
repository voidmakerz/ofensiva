"use client";

import { useActionState, useState } from "react";
import { criarRecompensa, type EstadoAcao } from "./acoes";

export function NovaRecompensa() {
  // Campos controlados: o React reinicia o formulário depois da action, e num erro a pessoa
  // perderia o que digitou.
  const [descricao, setDescricao] = useState("");
  const [semanas, setSemanas] = useState("8");
  const [estado, enviar, enviando] = useActionState(async (anterior: EstadoAcao, dados: FormData) => {
    const novo = await criarRecompensa(anterior, dados);
    if (!novo.erro) {
      setDescricao("");
      setSemanas("8");
    }
    return novo;
  }, { erro: null });

  return (
    <form action={enviar} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        Recompensa
        <input
          name="descricao"
          required
          maxLength={80}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex.: tênis novo"
          className="rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-base"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Ofensiva de quantas semanas?
        <input
          name="semanas"
          type="number"
          required
          min={1}
          max={520}
          inputMode="numeric"
          value={semanas}
          onChange={(e) => setSemanas(e.target.value)}
          className="w-24 rounded-lg border border-neutral-700 bg-neutral-900 px-3 py-2 text-base"
        />
      </label>
      <button
        type="submit"
        disabled={enviando}
        className="rounded-lg bg-neutral-100 px-4 py-2 font-medium text-neutral-950 disabled:opacity-50"
      >
        {enviando ? "Salvando..." : "Cadastrar recompensa"}
      </button>
      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
    </form>
  );
}

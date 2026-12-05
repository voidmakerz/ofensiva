"use client";

import { useActionState, useState } from "react";
import { Icone } from "@/components/Icone";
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
    <form action={enviar} className="flex flex-col gap-3 rounded-2xl border-2 border-dashed border-borda p-3.5">
      <p className="font-extrabold">Nova recompensa</p>
      <label className="flex flex-col gap-1.5">
        <span className="rotulo">O que você vai se dar?</span>
        <input
          name="descricao"
          required
          maxLength={80}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex.: tênis novo"
          className="campo"
        />
      </label>
      <label className="flex items-center gap-3">
        <span className="rotulo flex-1">Quando a ofensiva chegar a quantas semanas?</span>
        <input
          name="semanas"
          type="number"
          required
          min={1}
          max={520}
          inputMode="numeric"
          value={semanas}
          onChange={(e) => setSemanas(e.target.value)}
          className="campo w-24 text-center"
        />
      </label>
      <button type="submit" disabled={enviando} className="botao-principal">
        <Icone nome="presente" className="h-5 w-5" />
        {enviando ? "Salvando..." : "Cadastrar recompensa"}
      </button>
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
    </form>
  );
}

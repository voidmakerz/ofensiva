"use client";

import { useState, useTransition } from "react";
import { Icone } from "@/components/Icone";
import { contestarCheckin } from "./acoes";

// Confirmação na própria tela (sem window.confirm). O grupo nunca vê quem contestou.
export function Contestar({ checkinId, contestei, pode }: { checkinId: string; contestei: boolean; pode: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  if (contestei) return <p className="text-xs font-semibold text-apoio">Você contestou este check-in.</p>;
  if (!pode) return null;

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="flex items-center gap-1 self-start text-xs font-bold text-apoio underline underline-offset-4"
      >
        <Icone nome="bandeira" className="h-3.5 w-3.5" />
        Contestar (não parece treino?)
      </button>
    );
  }

  function confirmar() {
    setErro(null);
    startTransition(async () => {
      const r = await contestarCheckin(checkinId);
      if (r.erro) setErro(r.erro);
      else setConfirmando(false);
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-perigo/40 bg-superficie-2 p-3.5 text-sm">
      <p className="font-semibold">
        Contestar este check-in? Se mais da metade do grupo contestar, ele deixa de valer. Ninguém fica sabendo
        quem contestou.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={confirmar}
          disabled={pendente}
          className="flex-1 rounded-xl bg-perigo px-3 py-2.5 font-extrabold text-[#2a0b08] disabled:opacity-50"
        >
          {pendente ? "Contestando..." : "Sim, contestar"}
        </button>
        <button
          type="button"
          onClick={() => setConfirmando(false)}
          disabled={pendente}
          className="flex-1 rounded-xl border-2 border-borda px-3 py-2.5 font-extrabold"
        >
          Cancelar
        </button>
      </div>
      {erro && (
        <p role="alert" className="mensagem-erro">
          {erro}
        </p>
      )}
    </div>
  );
}

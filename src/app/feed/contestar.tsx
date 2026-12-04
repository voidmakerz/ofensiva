"use client";

import { useState, useTransition } from "react";
import { contestarCheckin } from "./acoes";

// Confirmação na própria tela (sem window.confirm). O grupo nunca vê quem contestou.
export function Contestar({ checkinId, contestei, pode }: { checkinId: string; contestei: boolean; pode: boolean }) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();

  if (contestei) return <p className="text-xs text-neutral-400">Você contestou este check-in.</p>;
  if (!pode) return null;

  if (!confirmando) {
    return (
      <button
        type="button"
        onClick={() => setConfirmando(true)}
        className="self-start text-xs text-neutral-400 underline"
      >
        Contestar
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
    <div className="flex flex-col gap-2 rounded-lg border border-neutral-700 p-3 text-sm">
      <p>
        Contestar este check-in? Se mais da metade do grupo contestar, ele deixa de valer. Ninguém fica sabendo
        quem contestou.
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={confirmar}
          disabled={pendente}
          className="rounded-full bg-neutral-100 px-3 py-1 text-neutral-950 disabled:opacity-50"
        >
          {pendente ? "Contestando..." : "Sim, contestar"}
        </button>
        <button type="button" onClick={() => setConfirmando(false)} disabled={pendente} className="underline">
          Cancelar
        </button>
      </div>
      {erro && (
        <p role="alert" className="text-red-400">
          {erro}
        </p>
      )}
    </div>
  );
}

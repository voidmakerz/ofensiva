"use client";

import { useEffect } from "react";

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Algo deu errado</h1>
      <p className="text-neutral-400">
        Não foi possível carregar esta tela. Confira sua internet e tente de novo.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="w-full rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950"
      >
        Tentar de novo
      </button>
    </main>
  );
}

"use client";

import { useEffect } from "react";
import { Jab } from "@/components/Jab";
import { Tela } from "@/components/Tela";

export default function Erro({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Tela centralizada>
      <div className="flex flex-col items-center gap-3 text-center">
        <Jab humor="triste" tamanho={150} decorativo />
        <h1 className="titulo-pagina">Levei um golpe aqui</h1>
        <p className="font-semibold text-apoio">
          Não foi possível carregar esta tela. Confira sua internet e tente de novo.
        </p>
      </div>
      <button type="button" onClick={() => retry()} className="botao-principal">
        Tentar de novo
      </button>
    </Tela>
  );
}

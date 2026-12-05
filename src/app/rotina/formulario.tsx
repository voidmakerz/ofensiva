"use client";

import { useActionState, useState } from "react";
import { Icone } from "@/components/Icone";
import { plural } from "@/lib/plural";
import { DIAS_SEMANA, validarDias } from "@/lib/rotina";
import { salvarRotina, type EstadoRotina } from "./acoes";

export function FormularioRotina({
  proximo,
  diasIniciais,
}: {
  proximo: string;
  diasIniciais: number[];
}) {
  const [dias, setDias] = useState<number[]>(diasIniciais);
  const [estado, enviar, enviando] = useActionState(
    (anterior: EstadoRotina, formData: FormData) => salvarRotina(anterior, formData),
    { erro: null } as EstadoRotina,
  );

  function alternar(valor: number) {
    setDias((atual) =>
      atual.includes(valor) ? atual.filter((d) => d !== valor) : [...atual, valor],
    );
  }

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="proximo" value={proximo} />
      {dias.map((d) => (
        <input key={d} type="hidden" name="dias" value={d} />
      ))}

      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-2">Dias de treino</legend>
        <div className="grid grid-cols-4 gap-2">
          {DIAS_SEMANA.map((d) => (
            <button
              key={d.valor}
              type="button"
              aria-pressed={dias.includes(d.valor)}
              onClick={() => alternar(d.valor)}
              className="opcao"
            >
              {d.curto}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="flex items-center gap-2 rounded-2xl bg-superficie-2 px-4 py-3 text-lg font-extrabold">
        <Icone nome="chama" className="h-5 w-5 text-brasa" />
        Meta semanal: {plural(dias.length, "treino", "treinos")}
      </p>
      <p className="text-sm font-semibold text-apoio">
        Fim de semana é opcional: marque só se pretende treinar.
      </p>

      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || !validarDias(dias)}
        className="botao-principal"
      >
        {enviando ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}

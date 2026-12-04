"use client";

import { useActionState, useState } from "react";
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
        <legend className="mb-2 text-sm text-neutral-300">Dias de treino</legend>
        <div className="grid grid-cols-4 gap-2">
          {DIAS_SEMANA.map((d) => (
            <button
              key={d.valor}
              type="button"
              aria-pressed={dias.includes(d.valor)}
              onClick={() => alternar(d.valor)}
              className={`rounded-lg border px-2 py-3 font-medium ${
                dias.includes(d.valor)
                  ? "border-neutral-100 bg-neutral-100 text-neutral-950"
                  : "border-neutral-700 bg-neutral-900 text-neutral-200"
              }`}
            >
              {d.curto}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="text-lg font-medium">Meta semanal: {plural(dias.length, "dia", "dias")}</p>
      <p className="text-sm text-neutral-400">
        Fim de semana é opcional: marque só se pretende treinar.
      </p>

      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || !validarDias(dias)}
        className="w-full rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950 disabled:opacity-50"
      >
        {enviando ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}

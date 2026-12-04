import { plural } from "@/lib/plural";
import type { Painel } from "@/lib/regras-servidor";
import { MAX_ESCUDOS, SEMANAS_POR_ESCUDO } from "@/lib/regras/ofensiva";

const cartao = "flex flex-col gap-1 rounded-xl bg-neutral-900 p-4";

export function Placar({ painel }: { painel: Painel }) {
  const { individual, grupo } = painel;
  return (
    <section aria-label="Ofensivas" className="grid grid-cols-2 gap-3">
      <div className={cartao}>
        <h2 className="text-sm text-neutral-400">Minha ofensiva</h2>
        <p className="text-3xl font-semibold">
          <span aria-hidden="true">🔥</span> {individual.ofensiva}
        </p>
        <p className="text-sm text-neutral-400">{individual.ofensiva === 1 ? "semana" : "semanas"}</p>
      </div>
      <div className={cartao}>
        <h2 className="text-sm text-neutral-400">Escudos</h2>
        <p className="text-3xl font-semibold">
          <span aria-hidden="true">🛡️</span> {individual.escudos}
        </p>
        <p className="text-sm text-neutral-400">
          {individual.escudos >= MAX_ESCUDOS
            ? `no máximo (${MAX_ESCUDOS})`
            : `${individual.contadorEscudo} de ${SEMANAS_POR_ESCUDO} semanas para o próximo`}
        </p>
      </div>
      <div className={`${cartao} col-span-2`}>
        <h2 className="text-sm text-neutral-400">Ofensiva do grupo</h2>
        <p className="text-2xl font-semibold">
          <span aria-hidden="true">👥</span> {plural(grupo.ofensiva, "semana", "semanas")}
        </p>
        {grupo.atual && (
          <p className="text-sm text-neutral-400">
            Esta semana: {grupo.atual.cumpriram} de {grupo.atual.participantes}{" "}
            {grupo.atual.cumpriram === 1 ? "cumpriu" : "cumpriram"} a meta. O grupo precisa de{" "}
            {grupo.atual.necessarios}.
          </p>
        )}
      </div>
      {individual.ultimaFechada?.provisoria && (
        <p className="col-span-2 text-xs text-neutral-400">
          O resultado da semana passada fica provisório até terça-feira.
        </p>
      )}
    </section>
  );
}

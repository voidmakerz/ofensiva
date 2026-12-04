import { plural } from "@/lib/plural";
import type { Painel } from "@/lib/regras-servidor";
import { segundaDa, somarDias } from "@/lib/regras/semana";
import { DIAS_SEMANA } from "@/lib/rotina";

function Resumo({ atual }: { atual: Painel["individual"]["atual"] }) {
  if (!atual) return <p className="text-lg">Sua contagem começa na segunda-feira.</p>;
  if (atual.pausada) return <p className="text-lg">Semana pausada.</p>;
  return (
    <p>
      <span className="text-4xl font-semibold">
        {atual.feitos} de {atual.meta}
      </span>{" "}
      <span className="text-neutral-400">{atual.meta === 1 ? "treino" : "treinos"}</span>
    </p>
  );
}

export function MinhaSemana({ painel }: { painel: Painel }) {
  const { individual, diasRotina, inicioDaContagem, feitosNaSemana, hoje } = painel;
  const atual = individual.atual;
  const segunda = segundaDa(hoje);
  const feitos = new Set(feitosNaSemana);
  const cumpriu = !!atual && atual.cumprida && !atual.pausada;

  return (
    <section aria-labelledby="minha-semana" className="flex flex-col gap-3 rounded-xl bg-neutral-900 p-4">
      <h2 id="minha-semana" className="text-sm text-neutral-400">
        Minha semana
      </h2>
      <Resumo atual={atual} />
      <ol className="grid grid-cols-7 gap-1 text-center text-xs">
        {DIAS_SEMANA.map((d) => {
          const data = somarDias(segunda, d.valor - 1);
          // Antes do início da contagem (primeira semana), o dia não é cobrado.
          const naRotina = inicioDaContagem !== null && data >= inicioDaContagem && diasRotina.includes(d.valor);
          const feito = feitos.has(data);
          const estado = feito ? "treinou" : naRotina ? "dia de rotina" : "folga";
          return (
            <li
              key={d.valor}
              aria-current={data === hoje ? "date" : undefined}
              className={[
                "flex flex-col items-center gap-1 rounded-lg py-2",
                feito ? "bg-emerald-500 font-semibold text-neutral-950" : "",
                !feito && naRotina ? "border border-neutral-500" : "",
                data === hoje ? "ring-2 ring-neutral-100" : "",
              ].join(" ")}
            >
              <span>{d.curto}</span>
              <span aria-hidden="true">{feito ? "✓" : naRotina ? "•" : " "}</span>
              <span className="sr-only">{estado}</span>
            </li>
          );
        })}
      </ol>
      {cumpriu && (
        <p className="comemorar rounded-lg bg-emerald-500/15 p-3 text-center font-medium text-emerald-300">
          🎉 Meta da semana cumprida!
        </p>
      )}
      {atual && !atual.pausada && !cumpriu && (
        <p className="text-sm text-neutral-400">
          {atual.meta - atual.feitos === 1 ? "Falta" : "Faltam"}{" "}
          {plural(atual.meta - atual.feitos, "treino", "treinos")} até domingo. Qualquer dia conta.
        </p>
      )}
    </section>
  );
}

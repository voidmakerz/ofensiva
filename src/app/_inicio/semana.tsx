import { Icone } from "@/components/Icone";
import { plural } from "@/lib/plural";
import type { Painel } from "@/lib/regras-servidor";
import { segundaDa, somarDias } from "@/lib/regras/semana";
import { DIAS_SEMANA } from "@/lib/rotina";

function Resumo({ atual }: { atual: Painel["individual"]["atual"] }) {
  if (!atual) return <p className="text-lg font-bold">Sua contagem começa na segunda-feira.</p>;
  if (atual.pausada) return <p className="text-lg font-bold">Semana pausada.</p>;
  return (
    <p className="flex items-baseline gap-2">
      <span className="font-titulo text-[38px] leading-none font-extrabold">
        {atual.feitos} de {atual.meta}
      </span>
      <span className="font-bold text-apoio">{atual.meta === 1 ? "treino" : "treinos"}</span>
    </p>
  );
}

export function MinhaSemana({ painel }: { painel: Painel }) {
  const { individual, diasRotina, inicioDaContagem, feitosNaSemana, hoje } = painel;
  const atual = individual.atual;
  const segunda = segundaDa(hoje);
  const feitos = new Set(feitosNaSemana);
  const cumpriu = !!atual && atual.cumprida && !atual.pausada;
  const progresso = atual && !atual.pausada && atual.meta > 0 ? Math.min(1, atual.feitos / atual.meta) : 0;

  return (
    <section aria-labelledby="minha-semana" className="cartao relative flex flex-col gap-4">
      <h2 id="minha-semana" className="text-sm font-extrabold text-apoio">
        Sua semana
      </h2>
      <Resumo atual={atual} />
      <ol className="grid grid-cols-7 gap-1 text-center">
        {DIAS_SEMANA.map((d) => {
          const data = somarDias(segunda, d.valor - 1);
          // Antes do início da contagem (primeira semana), o dia não é cobrado.
          const naRotina = inicioDaContagem !== null && data >= inicioDaContagem && diasRotina.includes(d.valor);
          const feito = feitos.has(data);
          const ehHoje = data === hoje;
          const estado = feito ? "treinou" : naRotina ? "dia de rotina" : "folga";
          return (
            <li
              key={d.valor}
              aria-current={ehHoje ? "date" : undefined}
              className="flex flex-col items-center gap-1 text-xs font-extrabold text-apoio"
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-full border-2 ${
                  feito ? "border-verde bg-verde text-[#08311a]" : "border-transparent bg-superficie-2"
                } ${ehHoje && !feito ? "border-brasa! shadow-[0_0_0_4px_rgba(255,106,43,0.18)]" : ""}`}
              >
                {feito ? (
                  <Icone nome="check" className="h-5 w-5" />
                ) : naRotina ? (
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-apoio/70" />
                ) : null}
              </span>
              <span className={ehHoje ? "text-texto" : ""}>{d.curto}</span>
              <span className="sr-only">{estado}</span>
            </li>
          );
        })}
      </ol>
      {atual && !atual.pausada && (
        <div
          role="progressbar"
          aria-label="Progresso da meta da semana"
          aria-valuemin={0}
          aria-valuemax={atual.meta}
          aria-valuenow={Math.min(atual.feitos, atual.meta)}
          className="h-2.5 overflow-hidden rounded-full bg-superficie-2"
        >
          <div
            className={`h-full rounded-full ${cumpriu ? "bg-verde" : "bg-linear-to-r from-brasa to-amarelo"}`}
            style={{ width: `${Math.max(progresso * 100, progresso > 0 ? 6 : 0)}%` }}
          />
        </div>
      )}
      {cumpriu && (
        <p className="comemorar rounded-2xl bg-verde/15 p-3 text-center font-extrabold text-verde">
          Meta da semana cumprida!
        </p>
      )}
      {atual && !atual.pausada && !cumpriu && (
        <p className="text-sm font-semibold text-apoio">
          {atual.meta - atual.feitos === 1 ? "Falta" : "Faltam"} {plural(atual.meta - atual.feitos, "treino", "treinos")}{" "}
          até domingo. Qualquer dia conta, não só os marcados com
          <span aria-hidden="true"> •</span>
          <span className="sr-only"> ponto</span>.
        </p>
      )}
    </section>
  );
}

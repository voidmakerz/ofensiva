import { Icone } from "@/components/Icone";
import type { Recomendacao } from "@/lib/regras/recomendacoes";

export function CartaoRecomendacao({ recomendacao }: { recomendacao: Recomendacao }) {
  const comemoracao = recomendacao.tipo === "comemoracao";
  return (
    <section
      aria-labelledby="recomendacao"
      className={`flex gap-3 rounded-3xl border p-4 ${comemoracao ? "border-verde/40 bg-verde/5" : "border-borda bg-superficie"}`}
    >
      <Icone nome="estrela" className={`mt-0.5 h-6 w-6 shrink-0 ${comemoracao ? "text-verde" : "text-amarelo"}`} />
      <div className="flex flex-col gap-1">
        <h2 id="recomendacao" className="font-extrabold">
          {recomendacao.titulo}
        </h2>
        <p className="text-sm font-semibold text-apoio">{recomendacao.texto}</p>
      </div>
    </section>
  );
}

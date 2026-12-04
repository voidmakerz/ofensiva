import type { Recomendacao } from "@/lib/regras/recomendacoes";

export function CartaoRecomendacao({ recomendacao }: { recomendacao: Recomendacao }) {
  const destaque = recomendacao.tipo === "comemoracao" ? "border-emerald-500/40" : "border-neutral-800";
  return (
    <section aria-labelledby="recomendacao" className={`flex flex-col gap-1 rounded-xl border p-4 ${destaque}`}>
      <h2 id="recomendacao" className="font-semibold">
        {recomendacao.titulo}
      </h2>
      <p className="text-sm text-neutral-300">{recomendacao.texto}</p>
    </section>
  );
}

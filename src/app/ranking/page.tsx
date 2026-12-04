import { Suspense } from "react";
import Link from "next/link";
import { exigirAcesso } from "@/lib/grupo";
import { carregarRanking } from "@/lib/regras-servidor";

const formatoMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

function nomeDoMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  return formatoMes.format(new Date(Date.UTC(a, m - 1, 1)));
}

async function Conteudo() {
  await exigirAcesso("/ranking");
  const ranking = await carregarRanking();
  // Sem redirect() aqui (ver src/app/page.tsx).
  if (!ranking) return <p className="text-neutral-400">Não foi possível carregar. Recarregue a página.</p>;

  return (
    <>
      <p className="text-sm text-neutral-400">
        Pontos de {nomeDoMes(ranking.mes)}: cada semana fechada vale até 100 (a meta cumprida). Treinar além da
        meta não dá ponto extra e semana pausada vale 0.
        {ranking.passadaProvisoria && " Os pontos da semana passada ainda podem mudar até terça."}
      </p>
      <ol className="flex flex-col gap-2">
        {ranking.linhas.map((l) => (
          <li
            key={l.id}
            className={`flex items-center gap-3 rounded-lg border px-4 py-3 ${
              l.eu ? "border-neutral-400" : "border-neutral-800"
            }`}
          >
            <span className="w-6 text-right text-neutral-400">{l.posicao}º</span>
            <span className="flex-1 font-medium">
              {l.nome}
              {l.eu && <span className="text-neutral-400"> (você)</span>}
            </span>
            <span className="flex flex-col items-end">
              <span className="text-lg font-semibold">{l.mes} pts</span>
              <span className="text-xs text-neutral-400">
                {l.semana === null ? "semana atual não conta" : `semana atual: ${l.semana} (parcial)`}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

export default function PaginaRanking() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <h1 className="text-3xl font-semibold">Ranking do mês</h1>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Conteudo />
      </Suspense>
      <Link href="/" className="text-sm text-neutral-300 underline">
        Voltar
      </Link>
    </main>
  );
}

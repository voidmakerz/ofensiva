import { Suspense } from "react";
import Link from "next/link";
import { Icone } from "@/components/Icone";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { exigirAcesso } from "@/lib/grupo";
import { carregarRanking } from "@/lib/regras-servidor";

const formatoMes = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

function nomeDoMes(mes: string): string {
  const [a, m] = mes.split("-").map(Number);
  const texto = formatoMes.format(new Date(Date.UTC(a, m - 1, 1)));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Ouro, prata e bronze para o pódio.
const PODIO = ["#ffc84a", "#c9d1d9", "#e09a5b"];

async function Conteudo() {
  await exigirAcesso("/ranking");
  const ranking = await carregarRanking();
  // Sem redirect() aqui (ver src/app/page.tsx).
  if (!ranking) return <p className="text-apoio">Não foi possível carregar. Recarregue a página.</p>;

  return (
    <>
      <p className="-mt-3 font-bold text-apoio">{nomeDoMes(ranking.mes)}</p>
      <ol className="flex flex-col gap-2.5">
        {ranking.linhas.map((l) => {
          const cor = PODIO[l.posicao - 1];
          return (
            <li
              key={l.id}
              className={`flex items-center gap-3 rounded-2xl border-2 bg-superficie px-4 py-3 ${
                l.eu ? "border-brasa" : "border-borda"
              }`}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full font-titulo text-lg font-extrabold"
                style={cor ? { background: cor, color: "#1f0f06" } : undefined}
              >
                {l.posicao}º
              </span>
              <Link href={`/membro/${l.id}`} className="flex-1 font-extrabold underline decoration-apoio/50 underline-offset-4">
                {l.nome}
                {l.eu && <span className="font-bold text-brasa"> (você)</span>}
              </Link>
              <span className="flex flex-col items-end">
                <span className="font-titulo text-xl leading-none font-extrabold">{l.mes} pts</span>
                <span className="text-xs font-semibold text-apoio">
                  {l.semana === null ? "semana atual não conta" : `+${l.semana} nesta semana (parcial)`}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      <section className="flex gap-3 rounded-3xl border border-borda bg-superficie p-4">
        <Icone nome="trofeu" className="mt-0.5 h-6 w-6 shrink-0 text-amarelo" />
        <div className="flex flex-col gap-1 text-sm font-semibold text-apoio">
          <h2 className="font-extrabold text-texto">Como os pontos funcionam</h2>
          <p>
            Cada semana fechada vale até 100 pontos, que é a meta cumprida. Treinar além da meta não dá ponto extra e
            semana pausada vale 0.
          </p>
          {ranking.passadaProvisoria && <p>Os pontos da semana passada ainda podem mudar até terça.</p>}
        </div>
      </section>
    </>
  );
}

export default function PaginaRanking() {
  return (
    <Tela abas>
      <Cabecalho titulo="Ranking do mês" />
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}

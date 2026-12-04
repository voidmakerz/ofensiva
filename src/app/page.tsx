import { Suspense } from "react";
import Link from "next/link";
import { recompensasParaAvisar } from "@/lib/conquistas";
import { carregarForca } from "@/lib/forca-servidor";
import { exigirAcesso } from "@/lib/grupo";
import { carregarPainel } from "@/lib/regras-servidor";
import { MeuPedidoDeForca, PedidosDosColegas } from "./_inicio/forca";
import { SairDaConta } from "./_inicio/sair";
import { Placar } from "./_inicio/placar";
import { CartaoRecomendacao } from "./_inicio/recomendacao";
import { MinhaSemana } from "./_inicio/semana";

async function Inicio() {
  const { meuGrupo: meu, perfil } = await exigirAcesso("/");
  if (!meu) return null; // exigirAcesso já redireciona quando não há grupo
  const [painel, liberadas, forca] = await Promise.all([carregarPainel(), recompensasParaAvisar(), carregarForca()]);
  // Só acontece numa corrida (ex.: saiu do grupo em outra aba). Sem redirect() aqui: na
  // renderização ele deixaria um redirect velho preso no <Activity> (ver src/proxy.ts).
  if (!painel) return <p className="text-neutral-400">Não foi possível carregar. Recarregue a página.</p>;

  return (
    <>
      <h1 className="text-2xl font-semibold">{meu.grupo.nome}</h1>
      <PedidosDosColegas forca={forca} />
      {liberadas.length > 0 && (
        <Link href="/recompensas" className="comemorar rounded-lg border border-neutral-600 px-4 py-3">
          <span aria-hidden="true">🎁 </span>
          {liberadas.length === 1
            ? `Recompensa liberada: ${liberadas[0].descricao}`
            : `${liberadas.length} recompensas liberadas`}
        </Link>
      )}
      <MinhaSemana painel={painel} />
      {painel.treinouHoje ? (
        <p className="rounded-lg border border-neutral-800 px-4 py-4 text-center text-lg font-medium">
          Check-in de hoje feito ✓
        </p>
      ) : (
        <Link
          href="/checkin"
          className="w-full rounded-lg bg-neutral-100 px-4 py-5 text-center text-xl font-semibold text-neutral-950"
        >
          Fazer check-in
        </Link>
      )}
      <MeuPedidoDeForca forca={forca} modalidade={perfil.modalidade} />
      <Placar painel={painel} />
      <CartaoRecomendacao recomendacao={painel.recomendacao} />
      <nav className="flex flex-wrap gap-4 text-sm text-neutral-300 underline">
        <Link href="/feed">Feed do grupo</Link>
        <Link href="/ranking">Ranking</Link>
        <Link href="/recompensas">Recompensas</Link>
        <Link href="/rotina">Minha rotina</Link>
        <Link href="/perfil">Perfil e grupo</Link>
      </nav>
      <SairDaConta />
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-5 p-6">
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Inicio />
      </Suspense>
    </main>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { Icone } from "@/components/Icone";
import { FalaDoJab } from "@/components/Jab";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { recompensasParaAvisar } from "@/lib/conquistas";
import { carregarForca } from "@/lib/forca-servidor";
import { exigirAcesso } from "@/lib/grupo";
import { falaDoJab } from "@/lib/mascote";
import { carregarPainel } from "@/lib/regras-servidor";
import { Apresentacao } from "./_inicio/apresentacao";
import { AvisoInstalar } from "./_inicio/instalar";
import { MeuPedidoDeForca, PedidosDosColegas } from "./_inicio/forca";
import { Placar } from "./_inicio/placar";
import { CartaoRecomendacao } from "./_inicio/recomendacao";
import { MinhaSemana } from "./_inicio/semana";

async function Inicio() {
  const { meuGrupo: meu, perfil } = await exigirAcesso("/");
  if (!meu) return null; // exigirAcesso já redireciona quando não há grupo
  const [painel, liberadas, forca] = await Promise.all([carregarPainel(), recompensasParaAvisar(), carregarForca()]);
  // Só acontece numa corrida (ex.: saiu do grupo em outra aba). Sem redirect() aqui: na
  // renderização ele deixaria um redirect velho preso no <Activity> (ver src/proxy.ts).
  if (!painel) return <p className="text-apoio">Não foi possível carregar. Recarregue a página.</p>;

  const fala = falaDoJab({
    nome: perfil.nome,
    hoje: painel.hoje,
    treinouHoje: painel.treinouHoje,
    diaDeRotina: painel.diaDeRotina,
    individual: painel.individual,
  });

  return (
    <>
      <Cabecalho subtitulo="Seu grupo" titulo={meu.grupo.nome} />
      <PedidosDosColegas forca={forca} />
      {liberadas.length > 0 && (
        <Link
          href="/recompensas"
          className="comemorar flex items-center gap-3 rounded-2xl border border-amarelo/40 bg-amarelo/10 px-4 py-3 font-extrabold text-amarelo"
        >
          <Icone nome="presente" />
          <span className="flex-1">
            {liberadas.length === 1
              ? `Recompensa liberada: ${liberadas[0].descricao}`
              : `${liberadas.length} recompensas liberadas`}
          </span>
          <Icone nome="seta" className="h-5 w-5" />
        </Link>
      )}

      <FalaDoJab humor={fala.humor}>{fala.texto}</FalaDoJab>

      {painel.treinouHoje ? (
        <p className="flex items-center justify-center gap-2 rounded-2xl border-2 border-verde/40 bg-verde/10 px-4 py-4 text-lg font-extrabold text-verde">
          <Icone nome="check" />
          Check-in de hoje feito
        </p>
      ) : (
        <Link href="/checkin" className="botao-principal">
          <Icone nome="camera" />
          Fazer check-in de hoje
        </Link>
      )}

      {painel.aguardandoValidacao > 0 && (
        <Link
          href="/feed"
          className="flex items-center gap-3 rounded-2xl border border-amarelo/40 bg-amarelo/10 px-4 py-3 text-sm font-extrabold text-amarelo"
        >
          <Icone nome="fotos" />
          <span className="flex-1">
            {painel.aguardandoValidacao === 1
              ? "1 check-in aguardando validação: peça para um colega tocar em “Vale!” no feed."
              : `${painel.aguardandoValidacao} check-ins aguardando validação: peça para um colega validar no feed.`}
          </span>
          <Icone nome="seta" className="h-5 w-5" />
        </Link>
      )}
      <MinhaSemana painel={painel} />
      <Placar
        ofensiva={painel.individual.ofensiva}
        escudos={painel.individual.escudos}
        contadorEscudo={painel.individual.contadorEscudo}
        ofensivaGrupo={painel.grupo.ofensiva}
        grupoAtual={painel.grupo.atual}
        provisoria={painel.individual.ultimaFechada?.provisoria ?? false}
      />
      <MeuPedidoDeForca forca={forca} modalidade={perfil.modalidade} />
      <CartaoRecomendacao recomendacao={painel.recomendacao} />
      <AvisoInstalar />
      <Apresentacao nome={perfil.nome} />
    </>
  );
}

export default function Home() {
  return (
    <Tela abas>
      <Suspense fallback={<Carregando />}>
        <Inicio />
      </Suspense>
    </Tela>
  );
}

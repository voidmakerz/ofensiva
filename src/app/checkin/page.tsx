import { Suspense } from "react";
import Link from "next/link";
import { Icone } from "@/components/Icone";
import { FalaDoJab, Jab } from "@/components/Jab";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { exigirAcesso } from "@/lib/grupo";
import { buscarCheckinDeHoje } from "@/lib/checkin-servidor";
import { modalidadeValida } from "@/lib/modalidades";
import { plural } from "@/lib/plural";
import { carregarPainel } from "@/lib/regras-servidor";
import { FormularioCheckin } from "./formulario";

const CORES_CONFETE = ["#ff6a2b", "#ffc84a", "#43d17a", "#5aa9ff", "#e8452c"];

// Posições fixas (sem Math.random): o HTML do servidor e o do navegador ficam iguais.
function Confete() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          className="confete"
          style={{
            left: `${(i * 37) % 100}%`,
            background: CORES_CONFETE[i % CORES_CONFETE.length],
            animationDelay: `${((i * 7) % 28) / 10}s`,
            animationDuration: `${2.2 + ((i * 13) % 16) / 10}s`,
          }}
        />
      ))}
    </div>
  );
}

async function Comemoracao() {
  const painel = await carregarPainel();
  const atual = painel?.individual.atual;
  let resumo = "Mandou bem! Seu treino já está no feed do grupo.";
  if (atual && !atual.pausada) {
    const faltam = atual.meta - atual.feitos;
    resumo = atual.cumprida
      ? `${atual.feitos} de ${atual.meta} na semana. Meta batida!`
      : `${atual.feitos} de ${atual.meta} na semana. ${faltam === 1 ? "Falta só 1!" : `Faltam ${faltam}.`}`;
  }

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-3 text-center">
      <Confete />
      <Jab humor="comemorando" tamanho={190} className="pular" />
      <h1 className="font-titulo text-[34px] leading-none font-extrabold">Check-in feito!</h1>
      <p className="text-lg font-bold text-apoio">{resumo}</p>
      {painel && (
        <ul className="my-2 flex flex-wrap justify-center gap-2">
          <li className="flex items-center gap-1.5 rounded-full border border-borda bg-superficie px-3 py-1.5 text-sm font-extrabold">
            <Icone nome="chama" className="h-4 w-4 text-brasa" />
            Ofensiva: {plural(painel.individual.ofensiva, "semana", "semanas")}
          </li>
          <li className="flex items-center gap-1.5 rounded-full border border-borda bg-superficie px-3 py-1.5 text-sm font-extrabold">
            <Icone nome="escudo" className="h-4 w-4 text-azul" />
            {plural(painel.individual.escudos, "escudo", "escudos")}
          </li>
        </ul>
      )}
      <div className="mt-2 flex w-full flex-col gap-3">
        <Link href="/feed" className="botao-principal">
          <Icone nome="fotos" />
          Ver o feed do grupo
        </Link>
        <Link href="/" className="botao-secundario">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

async function Conteudo() {
  const { usuario, perfil, meuGrupo } = await exigirAcesso("/checkin");
  if (!meuGrupo) return null; // exigirAcesso já redireciona quando não há grupo
  const feito = await buscarCheckinDeHoje();

  if (feito) return <Comemoracao />;

  return (
    <>
      <Cabecalho titulo="Check-in de hoje" voltar="/" />
      <FalaDoJab humor="guarda" tamanho={80}>
        Mostra pro grupo como foi o treino!
      </FalaDoJab>
      <FormularioCheckin
        groupId={meuGrupo.grupo.id}
        userId={usuario.id}
        modalidadeInicial={modalidadeValida(perfil.modalidade) ? perfil.modalidade : null}
      />
    </>
  );
}

export default function PaginaCheckin() {
  return (
    <Tela>
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}

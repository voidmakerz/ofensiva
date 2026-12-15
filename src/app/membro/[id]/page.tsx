import { Suspense } from "react";
import Link from "next/link";
import { FotoAmpliavel } from "@/components/FotoAmpliavel";
import { Icone, ICONE_MODALIDADE } from "@/components/Icone";
import { Jab } from "@/components/Jab";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { formatarDia } from "@/lib/datas";
import { exigirAcesso } from "@/lib/grupo";
import { carregarMembro } from "@/lib/membro";
import { MODALIDADES } from "@/lib/modalidades";

async function Conteudo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await exigirAcesso(`/membro/${encodeURIComponent(id)}`);
  const m = await carregarMembro(id);

  if (!m) {
    return (
      <>
        <Cabecalho titulo="Perfil" voltar="/ranking" />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Jab humor="preocupado" tamanho={150} decorativo />
          <h2 className="font-titulo text-[24px] leading-tight font-extrabold">Essa pessoa não está no seu grupo</h2>
          <p className="font-semibold text-apoio">Ela pode ter saído do grupo. Veja quem está treinando com você no ranking.</p>
          <Link href="/ranking" className="botao-secundario">
            Ver o ranking
          </Link>
        </div>
      </>
    );
  }

  const modalidade = MODALIDADES.find((x) => x.valor === m.modalidade);
  const numeros = [
    { titulo: "Ofensiva", valor: m.ofensiva.ofensiva, legenda: m.ofensiva.ofensiva === 1 ? "semana" : "semanas", icone: "chama", cor: "text-brasa" },
    { titulo: "Escudos", valor: m.ofensiva.escudos, legenda: m.ofensiva.escudos === 1 ? "escudo" : "escudos", icone: "escudo", cor: "text-azul" },
    { titulo: "No mês", valor: m.pontosMes, legenda: "pontos no mês", icone: "trofeu", cor: "text-amarelo" },
  ] as const;

  return (
    <>
      <Cabecalho titulo={m.eu ? "Seu perfil" : m.nome} voltar="/ranking" />

      <section className="cartao flex items-center gap-4">
        {m.fotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.fotoUrl} alt="" className="h-20 w-20 rounded-full border-[3px] border-brasa object-cover" />
        ) : (
          <span aria-hidden="true" className="grid h-20 w-20 shrink-0 place-items-center rounded-full border-[3px] border-brasa bg-superficie-2 font-titulo text-3xl font-extrabold">
            {m.nome.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="flex flex-col gap-1">
          <span className="font-titulo text-[22px] leading-tight font-extrabold">{m.nome}</span>
          <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-apoio">
            {modalidade && (
              <span className="flex items-center gap-1">
                <Icone nome={ICONE_MODALIDADE[modalidade.valor]} className="h-4 w-4 text-brasa" />
                {modalidade.rotulo}
              </span>
            )}
            {m.admin && <span className="rounded-full bg-superficie-2 px-2 py-0.5 text-xs font-extrabold">Admin</span>}
          </span>
        </div>
      </section>

      <ul role="list" className="grid grid-cols-3 gap-2.5">
        {numeros.map((n) => (
          <li
            key={n.titulo}
            className="flex flex-col items-center gap-1 rounded-2xl border-2 border-borda bg-superficie px-2 py-3 text-center"
          >
            <Icone nome={n.icone} className={`h-5 w-5 ${n.cor}`} />
            <span className={`font-titulo text-[26px] leading-none font-extrabold ${n.cor}`}>{n.valor}</span>
            <span className="text-xs font-bold text-apoio">{n.legenda}</span>
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-3">
        <h2 className="font-titulo text-xl font-extrabold">Últimos check-ins</h2>
        {m.checkins.length === 0 ? (
          <p className="font-semibold text-apoio">
            {m.eu ? "Você ainda não fez check-in neste grupo." : `${m.nome} ainda não fez check-in neste grupo.`}
          </p>
        ) : (
          <ul role="list" className="grid grid-cols-3 gap-2">
            {m.checkins.map((c) => (
              <li key={c.id} className="flex flex-col gap-1">
                {c.fotoUrl ? (
                  <FotoAmpliavel
                    src={c.fotoUrl}
                    alt={`Check-in de ${formatarDia(c.data_local)}`}
                    className={`aspect-square w-full rounded-2xl object-cover ${c.conta ? "" : "opacity-40"}`}
                  />
                ) : (
                  <div className="grid aspect-square w-full place-items-center rounded-2xl bg-superficie-2 text-xs font-semibold text-apoio">
                    Sem foto
                  </div>
                )}
                <span className="text-center text-xs font-bold text-apoio">
                  {formatarDia(c.data_local)}
                  {!c.conta && <span className="block text-perigo">{c.anulado ? "Não vale" : "Sem validação"}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function PaginaMembro({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Tela>
      <Suspense fallback={<Carregando />}>
        <Conteudo params={params} />
      </Suspense>
    </Tela>
  );
}

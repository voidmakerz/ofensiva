import { Suspense } from "react";
import Link from "next/link";
import { FotoAmpliavel } from "@/components/FotoAmpliavel";
import { Icone, ICONE_MODALIDADE } from "@/components/Icone";
import { Jab } from "@/components/Jab";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { exigirAcesso } from "@/lib/grupo";
import { buscarFeed, TAMANHO_PAGINA } from "@/lib/feed";
import { formatarMomento } from "@/lib/datas";
import { MODALIDADES } from "@/lib/modalidades";
import { Contestar } from "./contestar";
import { Validar } from "./validar";
import { MeuCheckin } from "./meu-checkin";
import { Reacoes } from "./reacoes";

async function Conteudo({
  searchParams,
}: {
  searchParams: Promise<{ antes?: string | string[] }>;
}) {
  const { antes } = await searchParams;
  await exigirAcesso("/feed");
  const itens = await buscarFeed(Array.isArray(antes) ? antes[0] : antes);
  const agora = new Date();

  if (itens.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <Jab humor="preocupado" tamanho={170} decorativo />
        <h2 className="font-titulo text-[26px] leading-tight font-extrabold">Ninguém postou ainda</h2>
        <p className="font-semibold text-apoio">Que tal ser o primeiro? Seu check-in aparece aqui pro grupo todo.</p>
        <Link href="/checkin" className="botao-principal">
          <Icone nome="camera" />
          Fazer check-in
        </Link>
      </div>
    );
  }

  const ultimo = itens[itens.length - 1];

  return (
    <>
      <ul className="flex flex-col gap-4">
        {itens.map((c) => (
          <li key={c.id} className="cartao flex flex-col gap-3 p-4">
            <div className="flex items-center gap-3">
              {c.autor?.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.autor.fotoUrl} alt="" className="h-11 w-11 rounded-full border-2 border-brasa object-cover" />
              ) : (
                <span aria-hidden="true" className="grid h-11 w-11 place-items-center rounded-full border-2 border-brasa bg-superficie-2 font-extrabold">
                  {(c.autor?.nome ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="flex flex-1 flex-col">
                {c.autor ? (
                  <Link href={`/membro/${c.user_id}`} className="font-extrabold underline decoration-apoio/50 underline-offset-4">
                    {c.autor.nome}
                  </Link>
                ) : (
                  <span className="font-extrabold">Ex-membro</span>
                )}
                <span className="text-xs font-semibold text-apoio">{formatarMomento(c.criado_em, agora)}</span>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-superficie-2 px-2.5 py-1 text-xs font-extrabold">
                <Icone nome={ICONE_MODALIDADE[c.modalidade] ?? "estrela"} className="h-4 w-4 text-brasa" />
                {MODALIDADES.find((m) => m.valor === c.modalidade)?.rotulo ?? c.modalidade}
              </span>
            </div>
            {(c.minimo || c.situacao !== "vale" || c.pistas.length > 0 || c.validacoes > 0) && (
              <p className="flex flex-wrap gap-2">
                <span className="sr-only">Situação: </span>
                {c.minimo && (
                  <span className="rounded-full bg-amarelo/15 px-2.5 py-0.5 text-xs font-extrabold text-amarelo">
                    Treino mínimo
                  </span>
                )}
                {c.situacao === "contestado" && (
                  <span className="rounded-full bg-perigo/15 px-2.5 py-0.5 text-xs font-extrabold text-perigo">
                    Não vale (contestado)
                  </span>
                )}
                {c.situacao === "aguardando" && (
                  <span className="rounded-full bg-amarelo/15 px-2.5 py-0.5 text-xs font-extrabold text-amarelo">
                    Aguardando validação
                  </span>
                )}
                {c.situacao === "nao_validado" && (
                  <span className="rounded-full bg-perigo/15 px-2.5 py-0.5 text-xs font-extrabold text-perigo">
                    Não vale (ninguém validou)
                  </span>
                )}
                {c.pistas.map((p) => (
                  <span
                    key={p.texto}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                      p.tipo === "ok" ? "bg-verde/15 text-verde" : "bg-superficie-2 text-apoio"
                    }`}
                  >
                    <span aria-hidden="true">{p.tipo === "ok" ? "✓ " : "⚠ "}</span>
                    {p.tipo === "alerta" && <span className="sr-only">Atenção: </span>}
                    {p.texto}
                  </span>
                ))}
                {c.validacoes > 0 && (
                  <span className="rounded-full bg-verde/15 px-2.5 py-0.5 text-xs font-extrabold text-verde">
                    Validado por {c.validacoes}
                  </span>
                )}
              </p>
            )}
            {c.fotoUrl ? (
              <FotoAmpliavel
                src={c.fotoUrl}
                alt={`Foto do check-in de ${c.autor?.nome ?? "ex-membro"}`}
                className="w-full rounded-2xl object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-2xl bg-superficie-2 text-sm font-semibold text-apoio">
                Foto indisponível
              </div>
            )}
            {c.comentario && <p className="font-semibold">{c.comentario}</p>}
            <Reacoes checkinId={c.id} reacoes={c.reacoes} meu={c.meu} />
            {c.meu ? (
              <MeuCheckin
                checkinId={c.id}
                modalidade={c.modalidade}
                comentario={c.comentario}
                minimo={c.minimo}
              />
            ) : (
              <div className="flex flex-col gap-3">
                <Validar checkinId={c.id} autor={c.autor?.nome ?? "ex-membro"} validei={c.validei} pode={c.podeValidar} />
                <Contestar checkinId={c.id} contestei={c.contestei} pode={c.podeContestar} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {itens.length === TAMANHO_PAGINA && (
        <Link href={`/feed?antes=${encodeURIComponent(ultimo.criado_em)}`} className="botao-secundario">
          Ver mais antigos
        </Link>
      )}
    </>
  );
}

export default function PaginaFeed({
  searchParams,
}: {
  searchParams: Promise<{ antes?: string | string[] }>;
}) {
  return (
    <Tela abas>
      <Cabecalho titulo="Feed do grupo" />
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}

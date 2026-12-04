import { Suspense } from "react";
import Link from "next/link";
import { exigirAcesso } from "@/lib/grupo";
import { buscarFeed, TAMANHO_PAGINA } from "@/lib/feed";
import { formatarMomento } from "@/lib/datas";
import { MODALIDADES } from "@/lib/modalidades";
import { Contestar } from "./contestar";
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
      <div className="flex flex-col gap-3">
        <p className="text-neutral-300">Nenhum check-in ainda. Que tal ser o primeiro?</p>
        <Link href="/checkin" className="text-neutral-100 underline">
          Fazer check-in
        </Link>
      </div>
    );
  }

  const ultimo = itens[itens.length - 1];

  return (
    <>
      <ul className="flex flex-col gap-6">
        {itens.map((c) => (
          <li key={c.id} className="flex flex-col gap-3 rounded-lg border border-neutral-800 p-4">
            <div className="flex items-center gap-3">
              {c.autor?.fotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.autor.fotoUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800 font-semibold">
                  {(c.autor?.nome ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="flex flex-col">
                <span className="font-medium">{c.autor?.nome ?? "Ex-membro"}</span>
                <span className="text-xs text-neutral-400">
                  {formatarMomento(c.criado_em, agora)}
                </span>
              </div>
            </div>
            <p className="flex items-center gap-2 text-sm text-neutral-300">
              {MODALIDADES.find((m) => m.valor === c.modalidade)?.rotulo ?? c.modalidade}
              {c.minimo && (
                <span className="rounded-full bg-neutral-800 px-2 py-0.5 text-xs">
                  Treino mínimo
                </span>
              )}
              {!c.vale && (
                <span className="rounded-full bg-red-950 px-2 py-0.5 text-xs text-red-200">Não vale</span>
              )}
            </p>
            {c.fotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={c.fotoUrl}
                alt="Foto do check-in"
                loading="lazy"
                className="w-full rounded-lg object-cover"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center rounded-lg bg-neutral-900 text-sm text-neutral-500">
                Foto indisponível
              </div>
            )}
            {c.comentario && <p>{c.comentario}</p>}
            <Reacoes checkinId={c.id} reacoes={c.reacoes} meu={c.meu} />
            <Contestar checkinId={c.id} contestei={c.contestei} pode={c.podeContestar} />
          </li>
        ))}
      </ul>
      {itens.length === TAMANHO_PAGINA && (
        <Link
          href={`/feed?antes=${encodeURIComponent(ultimo.criado_em)}`}
          className="text-center text-neutral-300 underline"
        >
          Ver mais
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
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <h1 className="text-3xl font-semibold">Feed do grupo</h1>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
      <Link href="/" className="text-sm text-neutral-300 underline">
        Voltar
      </Link>
    </main>
  );
}

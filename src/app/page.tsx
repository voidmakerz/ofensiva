import { Suspense } from "react";
import Link from "next/link";
import { exigirAcesso } from "@/lib/grupo";
import { buscarCheckinDeHoje } from "@/lib/checkin-servidor";
import { urlFoto } from "@/lib/perfil";
import { formatarCodigoConvite } from "@/lib/validacao";

async function Inicio() {
  const { meuGrupo: meu } = await exigirAcesso("/");
  if (!meu) return null; // exigirAcesso já redireciona quando não há grupo
  const feito = await buscarCheckinDeHoje();
  const fotos = await Promise.all(meu.membros.map((m) => urlFoto(m.perfil.foto_path)));

  return (
    <>
      <h1 className="text-3xl font-semibold">{meu.grupo.nome}</h1>
      {feito ? (
        <p className="text-lg font-medium">Check-in de hoje feito ✓</p>
      ) : (
        <Link
          href="/checkin"
          className="w-full rounded-lg bg-neutral-100 px-4 py-5 text-center text-xl font-semibold text-neutral-950"
        >
          Fazer check-in
        </Link>
      )}
      <div className="flex gap-4 text-sm text-neutral-300 underline">
        <Link href="/feed">Feed do grupo</Link>
        <Link href="/rotina">Minha rotina</Link>
      </div>
      <p className="text-neutral-400">
        Código do convite:{" "}
        <strong className="tracking-widest text-neutral-100">
          {formatarCodigoConvite(meu.grupo.codigo_convite)}
        </strong>
      </p>
      <ul className="flex flex-col gap-3">
        {meu.membros.map((m, i) => (
          <li key={m.id} className="flex items-center gap-3">
            {fotos[i] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={fotos[i]!} alt="" className="h-10 w-10 rounded-full object-cover" />
            ) : (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-800 font-semibold">
                {m.perfil.nome.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span>{m.perfil.nome}</span>
            {m.papel === "admin" && <span className="text-xs text-neutral-400">admin</span>}
          </li>
        ))}
      </ul>
      <Link href="/perfil" className="text-sm text-neutral-300 underline">
        Perfil e grupo
      </Link>
      <form action="/sair" method="POST">
        <button type="submit" className="text-sm text-neutral-400 underline">
          Sair da conta
        </button>
      </form>
    </>
  );
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Inicio />
      </Suspense>
    </main>
  );
}

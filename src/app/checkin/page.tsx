import { Suspense } from "react";
import Link from "next/link";
import { exigirAcesso } from "@/lib/grupo";
import { buscarCheckinDeHoje } from "@/lib/checkin-servidor";
import { modalidadeValida } from "@/lib/modalidades";
import { FormularioCheckin } from "./formulario";

async function Conteudo() {
  const { usuario, perfil, meuGrupo } = await exigirAcesso("/checkin");
  if (!meuGrupo) return null; // exigirAcesso já redireciona quando não há grupo
  const feito = await buscarCheckinDeHoje();

  if (feito) {
    return (
      <>
        <p className="text-xl">Você já fez check-in hoje 💪</p>
        <Link href="/feed" className="text-neutral-300 underline">
          Ver o feed do grupo
        </Link>
      </>
    );
  }

  return (
    <FormularioCheckin
      groupId={meuGrupo.grupo.id}
      userId={usuario.id}
      modalidadeInicial={modalidadeValida(perfil.modalidade) ? perfil.modalidade : null}
    />
  );
}

export default function PaginaCheckin() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Check-in de hoje</h1>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

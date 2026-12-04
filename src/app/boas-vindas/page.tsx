import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FormularioPerfil } from "@/components/FormularioPerfil";
import { modalidadeValida } from "@/lib/modalidades";
import { buscarMeuPerfil, urlFoto } from "@/lib/perfil";
import { destinoObrigatorio } from "@/lib/roteamento";
import { usuarioAtual } from "@/lib/supabase/servidor";
import { caminhoSeguro } from "@/lib/validacao";

async function Perfil({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  const { proximo } = await searchParams;
  const destino = caminhoSeguro(Array.isArray(proximo) ? proximo[0] : proximo);

  const usuario = await usuarioAtual();
  const voltar = destinoObrigatorio(
    { logado: !!usuario, temPerfil: true, temGrupo: true, temRotina: true },
    `/boas-vindas?proximo=${encodeURIComponent(destino)}`,
  );
  if (voltar) redirect(voltar);

  const perfil = await buscarMeuPerfil();
  const fotoUrl = await urlFoto(perfil?.foto_path ?? null);

  return (
    <FormularioPerfil
      userId={usuario!.id}
      proximo={destino}
      nomeInicial={perfil?.nome ?? ""}
      modalidadeInicial={perfil && modalidadeValida(perfil.modalidade) ? perfil.modalidade : null}
      fotoUrlInicial={fotoUrl}
    />
  );
}

export default function PaginaBoasVindas({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Bem-vindo</h1>
      <p className="text-neutral-400">Conte como o grupo vai te ver.</p>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Perfil searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

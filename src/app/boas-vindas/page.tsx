import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FormularioPerfil } from "@/components/FormularioPerfil";
import { FalaDoJab } from "@/components/Jab";
import { Carregando, Tela } from "@/components/Tela";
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
    <Tela>
      <h1 className="titulo-pagina">Boas-vindas!</h1>
      <FalaDoJab humor="feliz">Prazer, eu sou o Jab! Conta pra mim como o grupo vai te ver.</FalaDoJab>
      <Suspense fallback={<Carregando />}>
        <Perfil searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}

import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_EMAIL_PENDENTE, estadoInicialEntrar } from "@/lib/entrar";
import { destinoAposAcao } from "@/lib/grupo";
import { usuarioAtual } from "@/lib/supabase/servidor";
import { caminhoSeguro } from "@/lib/validacao";
import { Jab } from "@/components/Jab";
import { Carregando, Tela } from "@/components/Tela";
import { Formulario } from "./formulario";

async function FormularioComDestino({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  const { proximo } = await searchParams;
  const destino = caminhoSeguro(Array.isArray(proximo) ? proximo[0] : proximo);

  // Quem já entrou não precisa ver o login (vai direto à etapa que falta, sem encadear redirects).
  if (await usuarioAtual()) redirect(await destinoAposAcao(destino));

  // Login em andamento (e-mail já enviado) volta direto para a etapa do código.
  const pendente = (await cookies()).get(COOKIE_EMAIL_PENDENTE)?.value;
  return <Formulario proximo={destino} estadoInicial={estadoInicialEntrar(pendente)} />;
}

export default function PaginaEntrar({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  return (
    <Tela centralizada>
      <div className="flex flex-col items-center gap-3 text-center">
        <Jab humor="guarda" tamanho={130} decorativo />
        <h1 className="titulo-pagina">Bora pra Ofensiva!</h1>
        <p className="font-semibold text-apoio">Digite seu e-mail e a gente manda um código para você entrar. Sem senha.</p>
      </div>
      <Suspense fallback={<Carregando />}>
        <FormularioComDestino searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}

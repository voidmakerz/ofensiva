import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_EMAIL_PENDENTE, estadoInicialEntrar } from "@/lib/entrar";
import { destinoAposAcao } from "@/lib/grupo";
import { usuarioAtual } from "@/lib/supabase/servidor";
import { caminhoSeguro } from "@/lib/validacao";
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
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Entrar</h1>
      <p className="text-neutral-400">
        Digite seu e-mail e enviaremos um código para você entrar.
      </p>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <FormularioComDestino searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

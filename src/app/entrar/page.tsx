import { Suspense } from "react";
import { caminhoSeguro } from "@/lib/validacao";
import { Formulario } from "./formulario";

async function FormularioComDestino({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  const { proximo } = await searchParams;
  const destino = caminhoSeguro(Array.isArray(proximo) ? proximo[0] : proximo);
  return <Formulario proximo={destino} />;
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

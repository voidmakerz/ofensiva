import { Suspense } from "react";
import { redirect } from "next/navigation";
import { exigirAcesso } from "@/lib/grupo";
import { normalizarCodigoConvite } from "@/lib/validacao";
import { FormularioCriarGrupo, FormularioEntrarComCodigo } from "./formularios";

async function Blocos({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string | string[] }>;
}) {
  const { meuGrupo } = await exigirAcesso("/grupo");
  if (meuGrupo) redirect("/");

  const { codigo } = await searchParams;
  const bruto = Array.isArray(codigo) ? codigo[0] : codigo;
  const codigoInicial = bruto ? (normalizarCodigoConvite(bruto) ?? "") : "";

  return (
    <>
      <section className="flex flex-col gap-4 rounded-xl border border-neutral-800 p-5">
        <h2 className="text-xl font-semibold">Criar grupo</h2>
        <FormularioCriarGrupo />
      </section>
      <section className="flex flex-col gap-4 rounded-xl border border-neutral-800 p-5">
        <h2 className="text-xl font-semibold">Entrar com código</h2>
        <FormularioEntrarComCodigo codigoInicial={codigoInicial} />
      </section>
    </>
  );
}

export default function PaginaGrupo({
  searchParams,
}: {
  searchParams: Promise<{ codigo?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Seu grupo</h1>
      <p className="text-neutral-400">Crie um grupo ou entre em um que já existe.</p>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Blocos searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

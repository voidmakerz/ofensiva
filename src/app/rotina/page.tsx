import { Suspense } from "react";
import { exigirAcesso } from "@/lib/grupo";
import { dataLocalSP, formatarDia } from "@/lib/datas";
import { descreverDias } from "@/lib/rotina";
import { buscarMinhaRotina } from "@/lib/rotina-servidor";
import { caminhoSeguro } from "@/lib/validacao";
import { FormularioRotina } from "./formulario";

async function Conteudo({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  const { proximo } = await searchParams;
  const destino = caminhoSeguro(Array.isArray(proximo) ? proximo[0] : proximo);
  await exigirAcesso("/rotina");
  const { vigente, pendente } = await buscarMinhaRotina();
  const base = pendente ?? vigente;

  return (
    <>
      {vigente && (
        <div className="flex flex-col gap-1">
          <p>Sua rotina: {descreverDias(vigente.dias)}</p>
          <p className="text-sm text-neutral-400">
            {vigente.vale_a_partir_de === dataLocalSP(new Date())
              ? "Correções feitas hoje valem na hora"
              : "Mudanças valem a partir da próxima segunda"}
          </p>
        </div>
      )}
      {pendente && (
        <p className="text-sm text-neutral-300">
          A partir de {formatarDia(pendente.vale_a_partir_de)}: {descreverDias(pendente.dias)}
        </p>
      )}
      <FormularioRotina proximo={destino} diasIniciais={base?.dias ?? []} />
    </>
  );
}

export default function PaginaRotina({
  searchParams,
}: {
  searchParams: Promise<{ proximo?: string | string[] }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-semibold">Sua rotina de treino</h1>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

import { Suspense } from "react";
import { exigirAcesso } from "@/lib/grupo";
import { dataLocalSP, formatarDia } from "@/lib/datas";
import { descreverDias } from "@/lib/rotina";
import { buscarMinhaRotina } from "@/lib/rotina-servidor";
import { caminhoSeguro } from "@/lib/validacao";
import { FalaDoJab } from "@/components/Jab";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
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
        <div className="cartao flex flex-col gap-1 p-4">
          <p className="font-extrabold">Sua rotina: {descreverDias(vigente.dias)}</p>
          <p className="text-sm font-semibold text-apoio">
            {vigente.vale_a_partir_de === dataLocalSP(new Date())
              ? "Correções feitas hoje valem na hora"
              : "Mudanças valem a partir da próxima segunda"}
          </p>
        </div>
      )}
      {pendente && (
        <p className="rounded-2xl bg-azul/10 px-4 py-3 text-sm font-bold text-azul">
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
    <Tela>
      <Cabecalho titulo="Sua rotina de treino" voltar="/perfil" />
      <FalaDoJab humor="guarda">
        Marque os dias em que você pretende treinar. A quantidade de dias vira sua meta da semana, e qualquer dia
        conta.
      </FalaDoJab>
      <Suspense fallback={<Carregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}

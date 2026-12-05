import { Suspense } from "react";
import { redirect } from "next/navigation";
import { exigirAcesso } from "@/lib/grupo";
import { normalizarCodigoConvite } from "@/lib/validacao";
import { FalaDoJab } from "@/components/Jab";
import { Icone } from "@/components/Icone";
import { Carregando, Tela } from "@/components/Tela";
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
      <section className="cartao flex flex-col gap-4">
        <h2 className="flex items-center gap-2 font-titulo text-xl font-extrabold">
          <Icone nome="link" className="h-5 w-5 text-brasa" />
          Recebeu um código?
        </h2>
        <FormularioEntrarComCodigo codigoInicial={codigoInicial} />
      </section>
      <p className="text-center text-sm font-extrabold text-apoio">ou</p>
      <section className="cartao flex flex-col gap-4">
        <h2 className="flex items-center gap-2 font-titulo text-xl font-extrabold">
          <Icone nome="grupo" className="h-5 w-5 text-brasa" />
          Criar um grupo novo
        </h2>
        <FormularioCriarGrupo />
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
    <Tela>
      <h1 className="titulo-pagina">Seu grupo</h1>
      <FalaDoJab humor="guarda">Treinar junto é mais fácil! Entre no grupo dos seus amigos ou crie o seu.</FalaDoJab>
      <Suspense fallback={<Carregando />}>
        <Blocos searchParams={searchParams} />
      </Suspense>
    </Tela>
  );
}

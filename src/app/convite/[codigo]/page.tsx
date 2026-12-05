import { Suspense } from "react";
import Link from "next/link";
import { exigirAcesso } from "@/lib/grupo";
import { normalizarCodigoConvite } from "@/lib/validacao";
import { BotaoEntrarNoConvite } from "@/app/grupo/formularios";
import { Jab } from "@/components/Jab";
import { Carregando, Tela } from "@/components/Tela";

async function Convite({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo: bruto } = await params;
  let texto = bruto;
  try {
    texto = decodeURIComponent(bruto);
  } catch {
    // mantém o texto original; o formato inválido é tratado abaixo
  }
  const codigo = normalizarCodigoConvite(texto);
  // O caminho preservado no login e no perfil é o mesmo link recebido.
  const { meuGrupo } = await exigirAcesso(`/convite/${encodeURIComponent(texto)}`);

  if (!codigo) {
    return (
      <>
        <div className="flex flex-col items-center gap-3 text-center">
          <Jab humor="preocupado" tamanho={140} decorativo />
          <h1 className="titulo-pagina">Código inválido</h1>
          <p className="font-semibold text-apoio">Esse link de convite não parece correto. Confira com quem te mandou.</p>
        </div>
        <Link href="/grupo" className="botao-secundario">
          Entrar com outro código
        </Link>
      </>
    );
  }

  if (meuGrupo) {
    return (
      <>
        <div className="flex flex-col items-center gap-3 text-center">
          <Jab humor="feliz" tamanho={140} decorativo />
          <h1 className="titulo-pagina">Você já participa de um grupo</h1>
          <p className="font-semibold text-apoio">Por enquanto dá para estar em um grupo só.</p>
        </div>
        <Link href="/" className="botao-principal">
          Ir para o início
        </Link>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col items-center gap-3 text-center">
        <Jab humor="comemorando" tamanho={150} decorativo />
        <h1 className="titulo-pagina">Chamaram você pra luta!</h1>
        <p className="font-semibold text-apoio">Entre no grupo para treinar junto e manter a ofensiva com seus amigos.</p>
      </div>
      <BotaoEntrarNoConvite codigo={codigo} />
    </>
  );
}

export default function PaginaConvite({ params }: { params: Promise<{ codigo: string }> }) {
  return (
    <Tela centralizada>
      <Suspense fallback={<Carregando />}>
        <Convite params={params} />
      </Suspense>
    </Tela>
  );
}

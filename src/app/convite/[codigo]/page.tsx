import { Suspense } from "react";
import Link from "next/link";
import { exigirAcesso } from "@/lib/grupo";
import { normalizarCodigoConvite } from "@/lib/validacao";
import { BotaoEntrarNoConvite } from "@/app/grupo/formularios";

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
        <h1 className="text-3xl font-semibold">Código inválido</h1>
        <p className="text-neutral-400">Esse link de convite não parece correto.</p>
        <Link href="/grupo" className="text-neutral-300 underline">
          Entrar com outro código
        </Link>
      </>
    );
  }

  if (meuGrupo) {
    return (
      <>
        <h1 className="text-3xl font-semibold">Você já participa de um grupo</h1>
        <Link href="/" className="text-neutral-300 underline">
          Ir para o início
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-3xl font-semibold">Você foi convidado</h1>
      <p className="text-neutral-400">Entre no grupo para treinar junto com seus amigos.</p>
      <BotaoEntrarNoConvite codigo={codigo} />
    </>
  );
}

export default function PaginaConvite({ params }: { params: Promise<{ codigo: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Convite params={params} />
      </Suspense>
    </main>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { FormularioPerfil } from "@/components/FormularioPerfil";
import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { exigirAcesso } from "@/lib/grupo";
import { modalidadeValida } from "@/lib/modalidades";
import { urlFoto } from "@/lib/perfil";
import { formatarCodigoConvite } from "@/lib/validacao";
import {
  gerarNovoCodigo,
  removerMembro,
  sairDoGrupo,
  transferirAdmin,
} from "./acoes";
import { CompartilharConvite } from "./convite";
import { Notificacoes } from "./notificacoes";
import { SecaoPausa } from "./pausa";

const secao = "flex flex-col gap-4 rounded-xl border border-neutral-800 p-5";

async function Conteudo() {
  const { usuario, perfil, meuGrupo } = await exigirAcesso("/perfil");
  if (!meuGrupo) return null; // exigirAcesso já redireciona quando não há grupo
  const fotoUrl = await urlFoto(perfil.foto_path);
  const outros = meuGrupo.membros.filter((m) => m.user_id !== usuario.id);

  return (
    <>
      <section className={secao}>
        <h2 className="text-xl font-semibold">Seu perfil</h2>
        <FormularioPerfil
          userId={usuario.id}
          proximo="/perfil"
          nomeInicial={perfil.nome}
          modalidadeInicial={
            modalidadeValida(perfil.modalidade) ? perfil.modalidade : null
          }
          fotoUrlInicial={fotoUrl}
        />
      </section>

      <section className={secao}>
        <Link href="/rotina" className="font-medium underline">
          Minha rotina
        </Link>
      </section>

      <SecaoPausa userId={usuario.id} className={secao} />

      <section className={secao}>
        <h2 className="text-xl font-semibold">Notificações</h2>
        <Notificacoes />
      </section>

      <section className={secao}>
        <h2 className="text-xl font-semibold">
          Convite para {meuGrupo.grupo.nome}
        </h2>
        <CompartilharConvite
          codigo={meuGrupo.grupo.codigo_convite}
          codigoFormatado={formatarCodigoConvite(meuGrupo.grupo.codigo_convite)}
        />
      </section>

      {meuGrupo.souAdmin && (
        <section className={secao}>
          <h2 className="text-xl font-semibold">Administração</h2>
          {outros.length === 0 ? (
            <p className="text-sm text-neutral-400">
              Você é a única pessoa no grupo por enquanto.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {outros.map((m) => (
                <li key={m.id} className="flex flex-col gap-2">
                  <span className="font-medium">{m.perfil.nome}</span>
                  <div className="grid grid-cols-2 gap-2">
                    <ConfirmarAcao
                      rotulo="Tornar admin"
                      pergunta={`Passar o cargo de admin para ${m.perfil.nome}? Você deixa de ser admin.`}
                      rotuloConfirmar="Tornar admin"
                      acao={transferirAdmin}
                      campos={{ userId: m.user_id }}
                    />
                    <ConfirmarAcao
                      rotulo="Remover"
                      pergunta={`Remover ${m.perfil.nome} do grupo?`}
                      rotuloConfirmar="Remover"
                      acao={removerMembro}
                      campos={{ userId: m.user_id }}
                      perigo
                      className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-400"
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <ConfirmarAcao
            rotulo="Gerar novo código"
            pergunta="Gerar um novo código? O código e o link atuais deixam de funcionar."
            rotuloConfirmar="Gerar novo código"
            acao={gerarNovoCodigo}
          />
        </section>
      )}

      <section className={secao}>
        <ConfirmarAcao
          rotulo="Sair do grupo"
          pergunta="Tem certeza que quer sair do grupo?"
          rotuloConfirmar="Sair do grupo"
          acao={sairDoGrupo}
          perigo
          className="w-full rounded-lg border border-red-900 px-4 py-3 text-red-400"
        />
      </section>
    </>
  );
}

export default function PaginaPerfil() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <Link href="/" className="text-sm text-neutral-400 underline">
        Voltar
      </Link>
      <h1 className="text-3xl font-semibold">Perfil e grupo</h1>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Conteudo />
      </Suspense>
    </main>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { SairDaConta } from "@/app/_inicio/sair";
import { FormularioPerfil } from "@/components/FormularioPerfil";
import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { Icone, type NomeIcone } from "@/components/Icone";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { exigirAcesso } from "@/lib/grupo";
import { modalidadeValida } from "@/lib/modalidades";
import { urlFoto } from "@/lib/perfil";
import { formatarCodigoConvite } from "@/lib/validacao";
import {
  excluirConta,
  gerarNovoCodigo,
  removerMembro,
  sairDoGrupo,
  transferirAdmin,
} from "./acoes";
import { CompartilharConvite } from "./convite";
import { NomeDoGrupo } from "./nome-grupo";
import { Notificacoes } from "./notificacoes";
import { SecaoPausa } from "./pausa";

const secao = "cartao flex flex-col gap-4";

function TituloSecao({ icone, children }: { icone: NomeIcone; children: React.ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 font-titulo text-xl font-extrabold">
      <Icone nome={icone} className="h-5 w-5 text-brasa" />
      {children}
    </h2>
  );
}

async function Conteudo() {
  const { usuario, perfil, meuGrupo } = await exigirAcesso("/perfil");
  if (!meuGrupo) return null; // exigirAcesso já redireciona quando não há grupo
  const fotoUrl = await urlFoto(perfil.foto_path);
  const outros = meuGrupo.membros.filter((m) => m.user_id !== usuario.id);

  return (
    <>
      <section className={secao}>
        <TituloSecao icone="usuario">Seu perfil</TituloSecao>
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

      <Link href="/rotina" className="cartao flex items-center gap-3 p-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-superficie-2 text-brasa">
          <Icone nome="calendario" />
        </span>
        <span className="flex flex-1 flex-col">
          <span className="font-extrabold">Minha rotina</span>
          <span className="text-sm font-semibold text-apoio">Dias de treino e meta da semana</span>
        </span>
        <Icone nome="seta" className="h-5 w-5 text-apoio" />
      </Link>

      <SecaoPausa userId={usuario.id} className={secao} />

      <section className={secao}>
        <TituloSecao icone="sino">Notificações</TituloSecao>
        <Notificacoes />
      </section>

      <section className={secao}>
        <TituloSecao icone="grupo">Convide para {meuGrupo.grupo.nome}</TituloSecao>
        <CompartilharConvite
          codigo={meuGrupo.grupo.codigo_convite}
          codigoFormatado={formatarCodigoConvite(meuGrupo.grupo.codigo_convite)}
        />
      </section>

      {meuGrupo.souAdmin && (
        <section className={secao}>
          <TituloSecao icone="escudo">Administração</TituloSecao>
          <NomeDoGrupo nomeAtual={meuGrupo.grupo.nome} />
          {outros.length === 0 ? (
            <p className="text-sm font-semibold text-apoio">
              Você é a única pessoa no grupo por enquanto. Mande o convite acima!
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {outros.map((m) => (
                <li key={m.id} className="flex flex-col gap-2">
                  <span className="font-extrabold">{m.perfil.nome}</span>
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
            icone="link"
          />
        </section>
      )}

      <section className="flex flex-col gap-3 pt-2">
        <SairDaConta />
        <ConfirmarAcao
          rotulo="Sair do grupo"
          pergunta="Tem certeza que quer sair do grupo?"
          rotuloConfirmar="Sair do grupo"
          acao={sairDoGrupo}
          perigo
        />
        {meuGrupo.souAdmin && outros.length > 0 ? (
          <p className="text-center text-xs font-semibold text-apoio">
            Para excluir sua conta, passe antes o cargo de admin para outra pessoa do grupo.
          </p>
        ) : (
          <ConfirmarAcao
            rotulo="Excluir minha conta"
            pergunta="Excluir sua conta para sempre? Seu perfil, seus check-ins com as fotos, reações e recompensas são apagados e não dá para recuperar. O grupo continua para os outros."
            rotuloConfirmar="Excluir para sempre"
            acao={excluirConta}
            className="botao-texto py-2 text-sm text-perigo"
            perigo
          />
        )}
      </section>
    </>
  );
}

export default function PaginaPerfil() {
  return (
    <Tela abas>
      <Cabecalho titulo="Perfil e grupo" />
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}

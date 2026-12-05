"use client";

import { useActionState } from "react";
import { criarGrupo, entrarNoGrupo, type EstadoGrupo } from "./acoes";

const inicial: EstadoGrupo = { erro: null };

const campo = "campo";
const botao = "botao-principal";

export function FormularioCriarGrupo() {
  const [estado, enviar, enviando] = useActionState(criarGrupo, inicial);
  return (
    <form action={enviar} className="flex flex-col gap-4">
      <label htmlFor="nome-grupo" className="rotulo">
        Nome do grupo
      </label>
      <input
        id="nome-grupo"
        name="nome"
        type="text"
        maxLength={40}
        required
        className={campo}
      />
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className={botao}>
        {enviando ? "Criando..." : "Criar grupo"}
      </button>
    </form>
  );
}

export function FormularioEntrarComCodigo({ codigoInicial }: { codigoInicial: string }) {
  const [estado, enviar, enviando] = useActionState(entrarNoGrupo, inicial);
  return (
    <form action={enviar} className="flex flex-col gap-4">
      <label htmlFor="codigo-grupo" className="rotulo">
        Código do convite
      </label>
      <input
        id="codigo-grupo"
        name="codigo"
        type="text"
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={7}
        defaultValue={codigoInicial}
        required
        className={`${campo} text-center uppercase tracking-[0.3em]`}
      />
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className={botao}>
        {enviando ? "Entrando..." : "Entrar no grupo"}
      </button>
    </form>
  );
}

export function BotaoEntrarNoConvite({ codigo }: { codigo: string }) {
  const [estado, enviar, enviando] = useActionState(entrarNoGrupo, inicial);
  return (
    <form action={enviar} className="flex flex-col gap-4">
      <input type="hidden" name="codigo" value={codigo} />
      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className={botao}>
        {enviando ? "Entrando..." : "Entrar no grupo"}
      </button>
    </form>
  );
}

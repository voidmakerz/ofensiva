"use client";

import { useActionState } from "react";
import { criarGrupo, entrarNoGrupo, type EstadoGrupo } from "./acoes";

const inicial: EstadoGrupo = { erro: null };

const campo =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-lg outline-none focus:border-neutral-400";
const botao =
  "w-full rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950 disabled:opacity-50";

export function FormularioCriarGrupo() {
  const [estado, enviar, enviando] = useActionState(criarGrupo, inicial);
  return (
    <form action={enviar} className="flex flex-col gap-4">
      <label htmlFor="nome-grupo" className="text-sm text-neutral-300">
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
        <p role="alert" className="text-sm text-red-400">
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
      <label htmlFor="codigo-grupo" className="text-sm text-neutral-300">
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
        className={`${campo} uppercase tracking-widest`}
      />
      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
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
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
      <button type="submit" disabled={enviando} className={botao}>
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}

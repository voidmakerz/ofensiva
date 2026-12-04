"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoEntrar } from "@/lib/entrar";
import { acaoEntrar } from "./acoes";

const campo =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-lg outline-none focus:border-neutral-400";
const botao =
  "w-full rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950 disabled:opacity-50";
const link = "w-full text-sm text-neutral-400 underline disabled:opacity-50";

// Botão de envio que mostra o rótulo de espera só no formulário que está sendo enviado.
function BotaoEnviar({
  rotulo,
  rotuloEnviando,
  ocupado,
  className,
}: {
  rotulo: string;
  rotuloEnviando: string;
  ocupado: boolean;
  className: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={ocupado} className={className}>
      {pending ? rotuloEnviando : rotulo}
    </button>
  );
}

function Mensagens({ estado }: { estado: EstadoEntrar }) {
  return (
    <>
      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="text-sm text-green-400">
          {estado.aviso}
        </p>
      )}
    </>
  );
}

export function Formulario({
  proximo,
  estadoInicial,
}: {
  proximo: string;
  estadoInicial: EstadoEntrar;
}) {
  // Um só estado: a tela mostra sempre o resultado da última ação (enviar, confirmar,
  // reenviar ou trocar de e-mail). A etapa inicial vem do cookie lido no servidor.
  const [estado, agir, ocupado] = useActionState(acaoEntrar, estadoInicial);

  if (estado.etapa === "email") {
    return (
      <form action={agir} className="flex flex-col gap-4">
        <input type="hidden" name="intencao" value="enviar" />
        <label htmlFor="email" className="text-sm text-neutral-300">
          Seu e-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={estado.email}
          required
          className={campo}
        />
        <Mensagens estado={estado} />
        <BotaoEnviar
          rotulo="Enviar código"
          rotuloEnviando="Enviando..."
          ocupado={ocupado}
          className={botao}
        />
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-neutral-300">
        Enviamos um código para seu e-mail{" "}
        <strong className="text-neutral-100">{estado.email}</strong>.
      </p>
      <form action={agir} className="flex flex-col gap-4">
        <input type="hidden" name="intencao" value="confirmar" />
        <input type="hidden" name="proximo" value={proximo} />
        <label htmlFor="codigo" className="text-sm text-neutral-300">
          Código
        </label>
        <input
          id="codigo"
          name="codigo"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]*"
          maxLength={11}
          required
          autoFocus
          className={`${campo} tracking-widest`}
        />
        <Mensagens estado={estado} />
        <BotaoEnviar
          rotulo="Entrar"
          rotuloEnviando="Entrando..."
          ocupado={ocupado}
          className={botao}
        />
      </form>
      <form action={agir}>
        <input type="hidden" name="intencao" value="reenviar" />
        <BotaoEnviar
          rotulo="Reenviar código"
          rotuloEnviando="Reenviando..."
          ocupado={ocupado}
          className={link}
        />
      </form>
      <form action={agir}>
        <input type="hidden" name="intencao" value="trocar" />
        <BotaoEnviar
          rotulo="Usar outro e-mail"
          rotuloEnviando="Aguarde..."
          ocupado={ocupado}
          className={link}
        />
      </form>
    </div>
  );
}

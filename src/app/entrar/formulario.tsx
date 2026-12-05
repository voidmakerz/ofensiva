"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoEntrar } from "@/lib/entrar";
import { acaoEntrar } from "./acoes";

const campo = "campo";
const botao = "botao-principal";
const link = "botao-texto w-full";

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
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="text-sm font-bold text-verde">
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
        <label htmlFor="email" className="rotulo">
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
      <p className="cartao p-4 font-semibold text-apoio">
        Enviamos um código para <strong className="text-texto">{estado.email}</strong>. Confira também a caixa de
        spam.
      </p>
      <form action={agir} className="flex flex-col gap-4">
        <input type="hidden" name="intencao" value="confirmar" />
        <input type="hidden" name="proximo" value={proximo} />
        <label htmlFor="codigo" className="rotulo">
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
          className={`${campo} text-center text-2xl tracking-[0.3em]`}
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

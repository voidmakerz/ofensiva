"use client";

import { useActionState } from "react";
import { confirmarCodigo, enviarCodigo, type EstadoEntrar } from "./acoes";

const inicial: EstadoEntrar = { etapa: "email", email: "", erro: null, aviso: null };

const campo =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-lg outline-none focus:border-neutral-400";
const botao =
  "w-full rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950 disabled:opacity-50";

export function Formulario({ proximo }: { proximo: string }) {
  const [estadoEnvio, enviar, enviando] = useActionState(enviarCodigo, inicial);
  const [estadoConfirma, confirmar, confirmando] = useActionState(confirmarCodigo, inicial);
  const [estadoReenvio, reenviar, reenviando] = useActionState(enviarCodigo, inicial);

  // O estado mais recente de cada ação define a etapa; confirmação com erro mantém o código.
  const email = estadoConfirma.email || estadoReenvio.email || estadoEnvio.email;
  const noCodigo = estadoEnvio.etapa === "codigo" && estadoConfirma.etapa !== "email";

  if (!noCodigo) {
    return (
      <form action={enviar} className="flex flex-col gap-4">
        <label htmlFor="email" className="text-sm text-neutral-300">
          Seu e-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          defaultValue={estadoEnvio.email}
          required
          className={campo}
        />
        {estadoEnvio.erro && <p role="alert" className="text-sm text-red-400">{estadoEnvio.erro}</p>}
        <button type="submit" disabled={enviando} className={botao}>
          {enviando ? "Enviando..." : "Enviar código"}
        </button>
      </form>
    );
  }

  const erro = estadoConfirma.erro ?? estadoReenvio.erro;
  const aviso = estadoReenvio.aviso;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-neutral-300">
        Enviamos um código para seu e-mail <strong className="text-neutral-100">{email}</strong>.
      </p>
      <form action={confirmar} className="flex flex-col gap-4">
        <input type="hidden" name="email" value={email} />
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
        {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
        {aviso && !erro && <p className="text-sm text-green-400">{aviso}</p>}
        <button type="submit" disabled={confirmando} className={botao}>
          {confirmando ? "Entrando..." : "Entrar"}
        </button>
      </form>
      <form action={reenviar}>
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="reenvio" value="1" />
        <button
          type="submit"
          disabled={reenviando}
          className="w-full text-sm text-neutral-400 underline disabled:opacity-50"
        >
          {reenviando ? "Reenviando..." : "Reenviar código"}
        </button>
      </form>
    </div>
  );
}

"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { destinoAposAcao } from "@/lib/grupo";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import {
  COOKIE_EMAIL_PENDENTE,
  VALIDADE_EMAIL_PENDENTE,
  estadoInicialEntrar,
  type EstadoEntrar,
} from "@/lib/entrar";
import { caminhoSeguro, normalizarCodigoLogin, normalizarEmail } from "@/lib/validacao";

// Sem "secure" fixo, como os cookies de sessão do @supabase/ssr: em HTTP (ex.: teste no celular
// pela rede local) o navegador descartaria o cookie e o login não passaria da etapa do código.
const OPCOES_COOKIE = {
  httpOnly: true,
  sameSite: "lax",
  path: "/entrar",
} as const;

const EXPIROU = "O tempo para usar o código acabou. Digite seu e-mail de novo.";

async function emailPendente(): Promise<string | null> {
  const valor = (await cookies()).get(COOKIE_EMAIL_PENDENTE)?.value;
  const estado = estadoInicialEntrar(valor);
  return estado.etapa === "codigo" ? estado.email : null;
}

async function guardarEmailPendente(email: string) {
  (await cookies()).set(COOKIE_EMAIL_PENDENTE, email, {
    ...OPCOES_COOKIE,
    maxAge: VALIDADE_EMAIL_PENDENTE,
  });
}

async function esquecerEmailPendente() {
  (await cookies()).set(COOKIE_EMAIL_PENDENTE, "", { ...OPCOES_COOKIE, maxAge: 0 });
}

async function enviarCodigo(formData: FormData): Promise<EstadoEntrar> {
  const email = normalizarEmail(String(formData.get("email") ?? ""));
  if (!email) {
    return { etapa: "email", email: "", erro: "Digite um e-mail válido.", aviso: null };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) {
    return { etapa: "email", email, erro: mensagemDeErro(error), aviso: null };
  }

  await guardarEmailPendente(email);
  return { etapa: "codigo", email, erro: null, aviso: null };
}

async function reenviarCodigo(): Promise<EstadoEntrar> {
  const email = await emailPendente();
  if (!email) return { etapa: "email", email: "", erro: EXPIROU, aviso: null };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) {
    return { etapa: "codigo", email, erro: mensagemDeErro(error), aviso: null };
  }

  await guardarEmailPendente(email);
  return { etapa: "codigo", email, erro: null, aviso: "Enviamos um novo código." };
}

async function confirmarCodigo(formData: FormData): Promise<EstadoEntrar> {
  const email = await emailPendente();
  if (!email) return { etapa: "email", email: "", erro: EXPIROU, aviso: null };

  const token = normalizarCodigoLogin(String(formData.get("codigo") ?? ""));
  if (!token) {
    return { etapa: "codigo", email, erro: "Digite o código de 6 a 8 dígitos.", aviso: null };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    return {
      etapa: "codigo",
      email,
      erro: "Código inválido ou expirado. Peça um novo.",
      aviso: null,
    };
  }

  await esquecerEmailPendente();
  redirect(await destinoAposAcao(caminhoSeguro(String(formData.get("proximo") ?? ""))));
}

async function usarOutroEmail(anterior: EstadoEntrar): Promise<EstadoEntrar> {
  await esquecerEmailPendente();
  // Mantém o e-mail no campo para corrigir um erro de digitação.
  return { etapa: "email", email: anterior.email, erro: null, aviso: null };
}

// Uma única action para o formulário inteiro: o estado é sempre o da última ação executada.
export async function acaoEntrar(
  anterior: EstadoEntrar,
  formData: FormData,
): Promise<EstadoEntrar> {
  switch (formData.get("intencao")) {
    case "confirmar":
      return confirmarCodigo(formData);
    case "reenviar":
      return reenviarCodigo();
    case "trocar":
      return usarOutroEmail(anterior);
    default:
      return enviarCodigo(formData);
  }
}

"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { caminhoSeguro, normalizarCodigoLogin, normalizarEmail } from "@/lib/validacao";

export type EstadoEntrar = {
  etapa: "email" | "codigo";
  email: string;
  erro: string | null;
  aviso: string | null;
};

export async function enviarCodigo(
  _anterior: EstadoEntrar,
  formData: FormData,
): Promise<EstadoEntrar> {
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

  return {
    etapa: "codigo",
    email,
    erro: null,
    aviso: formData.get("reenvio") ? "Enviamos um novo código." : null,
  };
}

export async function confirmarCodigo(
  anterior: EstadoEntrar,
  formData: FormData,
): Promise<EstadoEntrar> {
  const email = normalizarEmail(String(formData.get("email") ?? ""));
  const token = normalizarCodigoLogin(String(formData.get("codigo") ?? ""));
  if (!email) {
    return { etapa: "email", email: "", erro: "Digite um e-mail válido.", aviso: null };
  }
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

  redirect(caminhoSeguro(String(formData.get("proximo") ?? "")));
}

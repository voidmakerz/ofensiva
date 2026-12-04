"use server";

import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { normalizarCodigoConvite, validarNome } from "@/lib/validacao";

export type EstadoGrupo = { erro: string | null };

export async function criarGrupo(_anterior: EstadoGrupo, formData: FormData): Promise<EstadoGrupo> {
  const nome = validarNome(String(formData.get("nome") ?? ""));
  if (!nome) return { erro: mensagemDeErro({ message: "nome_invalido" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("criar_grupo", { p_nome: nome });
  if (error) return { erro: mensagemDeErro(error) };

  redirect("/");
}

export async function entrarNoGrupo(
  _anterior: EstadoGrupo,
  formData: FormData,
): Promise<EstadoGrupo> {
  const codigo = normalizarCodigoConvite(String(formData.get("codigo") ?? ""));
  if (!codigo) return { erro: mensagemDeErro({ message: "codigo_invalido" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("entrar_no_grupo", { p_codigo: codigo });
  if (error) return { erro: mensagemDeErro(error) };

  redirect("/");
}

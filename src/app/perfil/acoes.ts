"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { ehUuid } from "@/lib/validacao";

export type EstadoAcao = { erro: string | null };

export async function sairDoGrupo(): Promise<EstadoAcao> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("sair_do_grupo");
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  redirect("/grupo");
}

async function acaoSobreMembro(
  rpc: "remover_membro" | "transferir_admin",
  formData: FormData,
): Promise<EstadoAcao> {
  const userId = String(formData.get("userId") ?? "");
  if (!ehUuid(userId))
    return { erro: mensagemDeErro({ message: "membro_invalido" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(rpc, { p_user_id: userId });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  return { erro: null };
}

export async function removerMembro(
  _anterior: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  return acaoSobreMembro("remover_membro", formData);
}

export async function transferirAdmin(
  _anterior: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  return acaoSobreMembro("transferir_admin", formData);
}

export async function gerarNovoCodigo(): Promise<EstadoAcao> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("gerar_novo_codigo");
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  return { erro: null };
}

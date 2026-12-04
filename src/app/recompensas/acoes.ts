"use server";

import { revalidatePath } from "next/cache";
import { mensagemDeErro } from "@/lib/erros";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { ehUuid } from "@/lib/validacao";

export type EstadoAcao = { erro: string | null };

// A liberação (D5) acontece quando a página renderiza de novo: sincronizarConquistas compara
// com a ofensiva atual e libera na hora se ela já chegou a N.
export async function criarRecompensa(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  const descricao = String(formData.get("descricao") ?? "").trim();
  const semanas = Number(formData.get("semanas"));
  if (descricao.length < 1 || descricao.length > 80 || !Number.isInteger(semanas) || semanas < 1 || semanas > 520) {
    return { erro: mensagemDeErro({ message: "recompensa_invalida" }) };
  }
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("criar_recompensa", { p_descricao: descricao, p_semanas: semanas });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/recompensas");
  revalidatePath("/");
  return { erro: null };
}

async function acaoSobreRecompensa(
  rpc: "apagar_recompensa" | "cumprir_recompensa",
  formData: FormData,
): Promise<EstadoAcao> {
  const id = String(formData.get("id") ?? "");
  if (!ehUuid(id)) return { erro: mensagemDeErro({ message: "recompensa_invalida" }) };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(rpc, { p_id: id });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/recompensas");
  revalidatePath("/");
  return { erro: null };
}

export async function apagarRecompensa(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  return acaoSobreRecompensa("apagar_recompensa", formData);
}

export async function cumprirRecompensa(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  return acaoSobreRecompensa("cumprir_recompensa", formData);
}

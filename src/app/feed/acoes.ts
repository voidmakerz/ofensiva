"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { emojiValido } from "@/lib/reacoes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function alternarReacao(
  checkinId: string,
  emoji: string,
): Promise<{ erro: string | null }> {
  if (typeof checkinId !== "string" || !UUID.test(checkinId)) {
    return { erro: mensagemDeErro({ message: "checkin_invalido" }) };
  }
  if (typeof emoji !== "string" || !emojiValido(emoji)) {
    return { erro: mensagemDeErro({ message: "emoji_invalido" }) };
  }
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("alternar_reacao", {
    p_checkin_id: checkinId,
    p_emoji: emoji,
  });
  if (error) return { erro: mensagemDeErro(error) };

  revalidatePath("/feed");
  return { erro: null };
}

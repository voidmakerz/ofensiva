"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { emojiValido } from "@/lib/reacoes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function alternarReacao(
  checkinId: string,
  emoji: string,
): Promise<{ erro: string | null; ligada: boolean | null }> {
  if (typeof checkinId !== "string" || !UUID.test(checkinId)) {
    return { erro: mensagemDeErro({ message: "checkin_invalido" }), ligada: null };
  }
  if (typeof emoji !== "string" || !emojiValido(emoji)) {
    return { erro: mensagemDeErro({ message: "emoji_invalido" }), ligada: null };
  }
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }), ligada: null };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("alternar_reacao", {
    p_checkin_id: checkinId,
    p_emoji: emoji,
  });
  if (error) return { erro: mensagemDeErro(error), ligada: null };

  // Sem revalidatePath: renderizar o /feed de novo geraria URLs de foto novas e baixaria
  // as fotos outra vez a cada toque. O cliente atualiza o resumo com o booleano devolvido.
  return { erro: null, ligada: data === true };
}

// Contestar é raro e muda a ofensiva: aqui vale renderizar de novo o feed e a tela inicial.
export async function contestarCheckin(checkinId: string): Promise<{ erro: string | null }> {
  if (typeof checkinId !== "string" || !UUID.test(checkinId)) {
    return { erro: mensagemDeErro({ message: "checkin_invalido" }) };
  }
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("contestar", { p_checkin_id: checkinId });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/feed");
  revalidatePath("/");
  return { erro: null };
}

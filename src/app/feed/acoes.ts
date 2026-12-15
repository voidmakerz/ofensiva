"use server";

import { revalidatePath } from "next/cache";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { emojiValido } from "@/lib/reacoes";
import { modalidadeValida } from "@/lib/modalidades";
import { validarComentario } from "@/lib/checkin";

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

// Validar muda a contagem (foto suspeita passa a contar): renderiza de novo o feed e o início.
export async function validarCheckin(checkinId: string): Promise<{ erro: string | null }> {
  if (typeof checkinId !== "string" || !UUID.test(checkinId)) {
    return { erro: mensagemDeErro({ message: "checkin_invalido" }) };
  }
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("validar_checkin", { p_checkin_id: checkinId });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/feed");
  revalidatePath("/");
  return { erro: null };
}

// Editar não muda a contagem: só o feed precisa ser renderizado de novo.
export async function editarCheckin(
  checkinId: string,
  dados: { modalidade: string; comentario: string; minimo: boolean },
): Promise<{ erro: string | null }> {
  if (typeof checkinId !== "string" || !UUID.test(checkinId)) {
    return { erro: mensagemDeErro({ message: "checkin_invalido" }) };
  }
  if (!modalidadeValida(dados?.modalidade)) return { erro: mensagemDeErro({ message: "modalidade_invalida" }) };
  const comentario = validarComentario(typeof dados.comentario === "string" ? dados.comentario : "");
  if (!comentario) return { erro: mensagemDeErro({ message: "comentario_invalido" }) };
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("editar_checkin", {
    p_checkin_id: checkinId,
    p_modalidade: dados.modalidade,
    p_comentario: comentario.valor ?? "",
    p_minimo: dados.minimo === true,
  });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/feed");
  return { erro: null };
}

// Apagar muda ofensiva, pontos, ranking e medalhas: renderiza tudo de novo.
export async function apagarCheckin(checkinId: string): Promise<{ erro: string | null }> {
  if (typeof checkinId !== "string" || !UUID.test(checkinId)) {
    return { erro: mensagemDeErro({ message: "checkin_invalido" }) };
  }
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const supabase = await criarClienteServidor();
  const { data: fotoPath, error } = await supabase.rpc("apagar_checkin", { p_checkin_id: checkinId });
  if (error) return { erro: mensagemDeErro(error) };

  // O check-in já saiu; se a remoção da foto falhar, ela só fica órfã no Storage (privada).
  if (typeof fotoPath === "string" && fotoPath) {
    const { error: erroFoto } = await supabase.storage.from("checkins").remove([fotoPath]);
    if (erroFoto) console.error("Falha ao remover a foto do check-in apagado:", erroFoto.message);
  }
  revalidatePath("/", "layout");
  return { erro: null };
}

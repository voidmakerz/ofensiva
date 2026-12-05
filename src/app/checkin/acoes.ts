"use server";

import { redirect } from "next/navigation";
import { destinoAposAcao, buscarMeuGrupo } from "@/lib/grupo";
import { usuarioAtual, criarClienteServidor } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { modalidadeValida } from "@/lib/modalidades";
import { fotoCheckinValida, validarComentario } from "@/lib/checkin";

export type EstadoCheckin = { erro: string | null };

export async function registrarCheckin(
  _anterior: EstadoCheckin,
  formData: FormData,
): Promise<EstadoCheckin> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const modalidade = String(formData.get("modalidade") ?? "");
  if (!modalidadeValida(modalidade)) return { erro: "Escolha uma modalidade." };

  const comentario = validarComentario(String(formData.get("comentario") ?? ""));
  if (!comentario) return { erro: mensagemDeErro({ message: "comentario_invalido" }) };

  const meu = await buscarMeuGrupo();
  if (!meu) return { erro: mensagemDeErro({ message: "sem_grupo" }) };

  const fotoPath = String(formData.get("foto_path") ?? "");
  if (!fotoCheckinValida(fotoPath, meu.grupo.id, usuario.id)) {
    return { erro: "Não foi possível usar essa foto. Tente outra." };
  }

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("fazer_checkin", {
    p_modalidade: modalidade,
    // A RPC apara e transforma vazio em null.
    p_comentario: comentario.valor ?? "",
    p_foto_path: fotoPath,
    p_minimo: formData.get("minimo") === "on",
  });
  if (error) return { erro: mensagemDeErro(error) };

  // A tela do check-in, já feito, vira a comemoração (com o resumo da semana).
  redirect(await destinoAposAcao("/checkin"));
}

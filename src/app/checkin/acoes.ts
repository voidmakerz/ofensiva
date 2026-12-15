"use server";

import { redirect } from "next/navigation";
import { destinoAposAcao, buscarMeuGrupo } from "@/lib/grupo";
import { usuarioAtual, criarClienteServidor } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { modalidadeValida } from "@/lib/modalidades";
import { fotoCheckinValida, validarComentario } from "@/lib/checkin";
import { dataIsoValida } from "@/lib/imagem/pistas";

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

  // Pistas da foto lidas no celular: só ajudam o grupo; valores estranhos viram "sem pista".
  const origem = String(formData.get("foto_origem") ?? "");
  const data = String(formData.get("foto_data") ?? "");
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("fazer_checkin", {
    p_foto_origem: origem === "camera" || origem === "galeria" ? origem : undefined,
    p_foto_data: dataIsoValida(data) ? data : undefined,
    p_foto_sem_dados: formData.get("foto_sem_dados") === "1",
    p_foto_marca_ia: formData.get("foto_marca_ia") === "1",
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

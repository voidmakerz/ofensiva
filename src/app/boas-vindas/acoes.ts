"use server";

import { redirect } from "next/navigation";
import { destinoAposAcao } from "@/lib/grupo";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { fotoPathValido, modalidadeValida } from "@/lib/modalidades";
import { caminhoSeguro, validarNome } from "@/lib/validacao";

export type EstadoPerfil = { erro: string | null };

export async function salvarPerfil(
  _anterior: EstadoPerfil,
  formData: FormData,
): Promise<EstadoPerfil> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const nome = validarNome(String(formData.get("nome") ?? ""));
  if (!nome) return { erro: mensagemDeErro({ message: "nome_invalido" }) };

  const modalidade = String(formData.get("modalidade") ?? "");
  if (!modalidadeValida(modalidade)) return { erro: "Escolha uma modalidade." };

  const fotoNova = String(formData.get("foto_path") ?? "");
  if (fotoNova && !fotoPathValido(fotoNova, usuario.id)) {
    return { erro: "Não foi possível usar essa foto. Tente outra." };
  }

  const supabase = await criarClienteServidor();
  const { data: atual } = await supabase
    .from("profiles")
    .select("foto_path")
    .eq("id", usuario.id)
    .maybeSingle();

  // Sem foto nova, foto_path fica de fora e o valor atual é mantido.
  const { error } = await supabase.from("profiles").upsert({
    id: usuario.id,
    nome,
    modalidade,
    ...(fotoNova ? { foto_path: fotoNova } : {}),
  });
  if (error) return { erro: mensagemDeErro(error) };

  // Remove a foto antiga (melhor esforço; falhar aqui não impede salvar).
  if (fotoNova && atual?.foto_path && atual.foto_path !== fotoNova) {
    await supabase.storage.from("avatares").remove([atual.foto_path]);
  }

  redirect(await destinoAposAcao(caminhoSeguro(String(formData.get("proximo") ?? ""))));
}

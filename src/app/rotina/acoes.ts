"use server";

import { redirect } from "next/navigation";
import { destinoAposAcao } from "@/lib/grupo";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { validarDias } from "@/lib/rotina";
import { caminhoSeguro } from "@/lib/validacao";

export type EstadoRotina = { erro: string | null };

export async function salvarRotina(
  _anterior: EstadoRotina,
  formData: FormData,
): Promise<EstadoRotina> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const dias = validarDias(formData.getAll("dias").map((d) => Number(d)));
  if (!dias) return { erro: mensagemDeErro({ message: "rotina_invalida" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("definir_rotina", { p_dias: dias });
  if (error) return { erro: mensagemDeErro(error) };

  redirect(await destinoAposAcao(caminhoSeguro(String(formData.get("proximo") ?? ""))));
}

"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { mensagemDeErro } from "@/lib/erros";
import { mensagemPedido, mensagemResposta } from "@/lib/forca";
import { buscarMeuGrupo } from "@/lib/grupo";
import { enviarPush } from "@/lib/push";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { ehUuid } from "@/lib/validacao";

export type EstadoAcao = { erro: string | null };

// Os destinatários e os nomes saem do grupo da sessão, nunca da tela.
export async function pedirForca(): Promise<EstadoAcao> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("pedir_forca");
  if (error) return { erro: mensagemDeErro(error) };

  const meu = await buscarMeuGrupo();
  if (meu) {
    const nome = meu.membros.find((m) => m.user_id === usuario.id)?.perfil.nome ?? "Alguém do grupo";
    const colegas = meu.membros.map((m) => m.user_id).filter((id) => id !== usuario.id);
    after(() => enviarPush(colegas, mensagemPedido(nome)));
  }
  revalidatePath("/");
  return { erro: null };
}

export async function responderForca(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  const pedidoId = String(formData.get("pedidoId") ?? "");
  const texto = String(formData.get("texto") ?? "").trim();
  if (!ehUuid(pedidoId)) return { erro: mensagemDeErro({ message: "pedido_invalido" }) };
  if (texto.length < 1 || texto.length > 140) return { erro: mensagemDeErro({ message: "resposta_invalida" }) };

  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };
  const supabase = await criarClienteServidor();
  const { data: resposta, error } = await supabase.rpc("responder_forca", { p_pedido_id: pedidoId, p_texto: texto });
  if (error) return { erro: mensagemDeErro(error) };

  // O pedido é do grupo da sessão (a RPC confere); a RLS deixa ler quem pediu.
  const { data: pedido } = await supabase.from("pedidos_forca").select("user_id").eq("id", pedidoId).maybeSingle();
  const meu = await buscarMeuGrupo();
  // Só avisa quem ainda está no grupo (a RPC também confere).
  if (pedido && meu?.membros.some((m) => m.user_id === pedido.user_id)) {
    const nome = meu.membros.find((m) => m.user_id === usuario.id)?.perfil.nome ?? "Alguém do grupo";
    after(() => enviarPush([pedido.user_id], mensagemResposta(nome, resposta.texto)));
  }
  revalidatePath("/");
  return { erro: null };
}

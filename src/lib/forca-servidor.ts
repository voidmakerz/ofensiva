import { cache } from "react";
import { buscarMeuGrupo } from "@/lib/grupo";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";

export type RespostaForca = { id: string; nome: string; texto: string; minha: boolean };
export type PedidoForca = { id: string; expiraEm: string; respostas: RespostaForca[] };
export type PedidoDeColega = PedidoForca & { nome: string; minhasRespostas: number };
export type Forca = { meu: PedidoForca | null; dosColegas: PedidoDeColega[] };

const vazio: Forca = { meu: null, dosColegas: [] };

// Recurso secundário da tela inicial: se falhar, ela abre sem os pedidos (o erro fica no log).
export const carregarForca = cache(async (): Promise<Forca> => {
  try {
    return await lerForca();
  } catch (e) {
    console.error("[forca] Falha ao carregar pedidos de força:", e instanceof Error ? e.message : e);
    return vazio;
  }
});

// Pedidos ativos (24h) do grupo atual, com as respostas. De quem saiu do grupo, não aparece.
async function lerForca(): Promise<Forca> {
  const usuario = await usuarioAtual();
  if (!usuario) return vazio;
  const meu = await buscarMeuGrupo();
  if (!meu) return vazio;
  const supabase = await criarClienteServidor();

  const { data: pedidos, error } = await supabase
    .from("pedidos_forca")
    .select("id, user_id, expira_em")
    .eq("group_id", meu.grupo.id)
    .gt("expira_em", new Date().toISOString())
    .order("criado_em", { ascending: false });
  if (error) throw new Error(`Falha ao buscar pedidos de força: ${error.message}`);
  const nomes = new Map(meu.membros.map((m) => [m.user_id, m.perfil.nome]));
  const ativos = pedidos.filter((p) => nomes.has(p.user_id));
  if (ativos.length === 0) return vazio;

  const { data: respostas, error: erroRespostas } = await supabase
    .from("respostas_forca")
    .select("id, pedido_id, user_id, texto")
    .in(
      "pedido_id",
      ativos.map((p) => p.id),
    )
    .order("criado_em");
  if (erroRespostas) throw new Error(`Falha ao buscar respostas: ${erroRespostas.message}`);

  const doPedido = (id: string): RespostaForca[] =>
    respostas
      .filter((r) => r.pedido_id === id)
      .map((r) => ({
        id: r.id,
        nome: nomes.get(r.user_id) ?? "Ex-membro",
        texto: r.texto,
        minha: r.user_id === usuario.id,
      }));

  const proprio = ativos.find((p) => p.user_id === usuario.id);
  return {
    meu: proprio ? { id: proprio.id, expiraEm: proprio.expira_em, respostas: doPedido(proprio.id) } : null,
    dosColegas: ativos
      .filter((p) => p.user_id !== usuario.id)
      .map((p) => {
        const resp = doPedido(p.id);
        return {
          id: p.id,
          nome: nomes.get(p.user_id) ?? "",
          expiraEm: p.expira_em,
          respostas: resp,
          minhasRespostas: resp.filter((r) => r.minha).length,
        };
      }),
  };
}

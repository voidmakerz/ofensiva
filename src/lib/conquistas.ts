import { cache } from "react";
import { dataLocalSP } from "@/lib/datas";
import { carregarHistorico } from "@/lib/regras-servidor";
import { medalhasConquistadas, recompensasParaLiberar } from "@/lib/regras/medalhas";
import { clienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/servidor";

// Grava as medalhas novas e libera as recompensas que a ofensiva já alcançou (D4, D5).
// Idempotente: só escreve o que falta. O usuário vem sempre da sessão, nunca da tela.
// Se a gravação falhar (ex.: chave secreta ausente), a página segue sem as novidades: o erro
// fica no log do servidor e a próxima visita tenta de novo.
export const sincronizarConquistas = cache(async (): Promise<void> => {
  const h = await carregarHistorico();
  if (!h) return;
  const supabase = await criarClienteServidor();
  const [medalhas, recompensas] = await Promise.all([
    supabase.from("medalhas").select("codigo").eq("user_id", h.usuarioId),
    supabase.from("recompensas").select("id, semanas, criado_em, liberada_em").eq("user_id", h.usuarioId),
  ]);
  if (medalhas.error) throw new Error(`Falha ao buscar medalhas: ${medalhas.error.message}`);
  if (recompensas.error) throw new Error(`Falha ao buscar recompensas: ${recompensas.error.message}`);

  const tenho = new Set(medalhas.data.map((m) => m.codigo));
  // "1º check-in" conta o check-in feito, mesmo que depois seja anulado: medalha não é retirada.
  const novas = medalhasConquistadas({ fezCheckin: h.meusCheckins.length > 0, semanas: h.individual.semanas }).filter(
    (c) => !tenho.has(c),
  );
  const liberar = recompensasParaLiberar(
    recompensas.data.map((r) => ({
      id: r.id,
      semanas: r.semanas,
      criadoEm: dataLocalSP(new Date(r.criado_em)),
      liberada: r.liberada_em !== null,
    })),
    h.individual,
  );
  if (novas.length === 0 && liberar.length === 0) return;

  try {
    const admin = clienteAdmin();
    if (novas.length > 0) {
      const { error } = await admin
        .from("medalhas")
        .upsert(
          novas.map((codigo) => ({ user_id: h.usuarioId, codigo })),
          { onConflict: "user_id,codigo", ignoreDuplicates: true },
        );
      if (error) throw new Error(`medalhas: ${error.message}`);
    }
    if (liberar.length > 0) {
      const { error } = await admin
        .from("recompensas")
        .update({ liberada_em: new Date().toISOString() })
        .eq("user_id", h.usuarioId)
        .is("liberada_em", null)
        .in("id", liberar);
      if (error) throw new Error(`recompensas: ${error.message}`);
    }
  } catch (e) {
    // Em produção, a causa mais provável é SUPABASE_SECRET_KEY faltando na Vercel.
    console.error("[conquistas] Falha ao gravar medalhas/recompensas:", e instanceof Error ? e.message : e);
  }
});

// Aviso da tela inicial: recompensas liberadas e ainda não cumpridas. É secundário: se falhar,
// a tela inicial abre sem ele (o erro fica no log).
export async function recompensasParaAvisar(): Promise<{ id: string; descricao: string }[]> {
  try {
    await sincronizarConquistas();
    const h = await carregarHistorico();
    if (!h) return [];
    const supabase = await criarClienteServidor();
    const { data, error } = await supabase
      .from("recompensas")
      .select("id, descricao")
      .eq("user_id", h.usuarioId)
      .not("liberada_em", "is", null)
      .is("cumprida_em", null)
      .order("semanas");
    if (error) throw new Error(error.message);
    return data;
  } catch (e) {
    console.error("Falha ao buscar o aviso de recompensas:", e instanceof Error ? e.message : e);
    return [];
  }
}

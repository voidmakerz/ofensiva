import { cache } from "react";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import type { Tables } from "@/lib/supabase/database.types";
import { dataLocalSP } from "@/lib/datas";

export type Rotina = Tables<"rotinas">;

// Vigente: a de maior vale_a_partir_de <= hoje (São Paulo). Pendente: a de data futura.
// Erro do banco lança, em vez de parecer "sem rotina".
export const buscarMinhaRotina = cache(async (): Promise<{
  vigente: Rotina | null;
  pendente: Rotina | null;
}> => {
  const usuario = await usuarioAtual();
  if (!usuario) return { vigente: null, pendente: null };
  const supabase = await criarClienteServidor();
  const hoje = dataLocalSP(new Date());

  const { data, error } = await supabase
    .from("rotinas")
    .select("*")
    .eq("user_id", usuario.id)
    .order("vale_a_partir_de", { ascending: false });
  if (error) throw new Error(`Falha ao buscar rotina: ${error.message}`);

  const todas = data ?? [];
  return {
    vigente: todas.find((r) => r.vale_a_partir_de <= hoje) ?? null,
    pendente: todas.find((r) => r.vale_a_partir_de > hoje) ?? null,
  };
});

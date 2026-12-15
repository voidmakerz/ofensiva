import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import type { Tables } from "@/lib/supabase/database.types";
import { dataLocalSP } from "@/lib/datas";

// O grupo não lê a coluna contestacoes (grant por coluna): saber quando o número sobe ajudaria
// a descobrir quem contestou. Toda leitura de checkins usa esta lista em vez de "*".
export const COLUNAS_CHECKIN =
  "id, user_id, group_id, criado_em, data_local, modalidade, comentario, foto_path, minimo, base_contestacao, anulado, foto_origem, foto_data, foto_sem_dados, foto_marca_ia, validacoes, suspeito, conta";

export type Checkin = Omit<Tables<"checkins">, "contestacoes">;

// Check-in da pessoa no dia de hoje (São Paulo), ou null. Erro do banco lança.
export async function buscarCheckinDeHoje(): Promise<Checkin | null> {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("checkins")
    .select(COLUNAS_CHECKIN)
    .eq("user_id", usuario.id)
    .eq("data_local", dataLocalSP(new Date()))
    .maybeSingle();
  if (error) throw new Error(`Falha ao buscar check-in de hoje: ${error.message}`);
  return data;
}

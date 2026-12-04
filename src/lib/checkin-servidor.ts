import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import type { Tables } from "@/lib/supabase/database.types";
import { dataLocalSP } from "@/lib/datas";

export type Checkin = Tables<"checkins">;

// Check-in da pessoa no dia de hoje (São Paulo), ou null. Erro do banco lança.
export async function buscarCheckinDeHoje(): Promise<Checkin | null> {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("checkins")
    .select("*")
    .eq("user_id", usuario.id)
    .eq("data_local", dataLocalSP(new Date()))
    .maybeSingle();
  if (error) throw new Error(`Falha ao buscar check-in de hoje: ${error.message}`);
  return data;
}

import { cache } from "react";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import type { Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;

export const buscarMeuPerfil = cache(async (): Promise<Profile | null> => {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", usuario.id)
    .maybeSingle();
  // Erro do banco não é "sem perfil": mandar para /boas-vindas esconderia a falha.
  if (error) throw new Error(`Falha ao buscar o perfil: ${error.message}`);
  return data;
});

export async function urlFoto(path: string | null): Promise<string | null> {
  if (!path) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.storage.from("avatares").createSignedUrl(path, 3600);
  if (error || !data) return null;
  return data.signedUrl;
}

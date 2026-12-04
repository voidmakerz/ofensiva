import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

// Cliente com a chave secreta: ignora a RLS. Só para o que a pessoa não pode gravar sozinha
// (medalhas, liberação de recompensas e, no bloco B, o push). Nunca recebe ids vindos da tela:
// quem chama passa o id do usuário da sessão.
let cliente: SupabaseClient<Database> | null = null;

export function clienteAdmin(): SupabaseClient<Database> {
  if (cliente) return cliente;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) throw new Error("SUPABASE_SECRET_KEY não configurada");
  cliente = createClient<Database>(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cliente;
}

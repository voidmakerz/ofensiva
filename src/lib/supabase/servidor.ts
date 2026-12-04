import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "./database.types";

export async function criarClienteServidor(): Promise<SupabaseClient<Database>> {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Chamado de um Server Component: não dá para gravar cookies nem cabeçalhos aqui.
            // O proxy renova a sessão e aplica os cabeçalhos anti-cache (Cache-Control etc.).
          }
        },
      },
    },
  );
}

// Memorizado por requisição (React.cache): páginas chamam várias vezes ao montar a tela.
// connection(): com partialPrefetching o prefetch de runtime já tem cookies, e o getClaims()
// lê Date.now() (validade do JWT). Os dados de sessão ficam só para a requisição de verdade.
export const usuarioAtual = cache(async (): Promise<{ id: string; email: string } | null> => {
  await connection();
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: typeof data.claims.email === "string" ? data.claims.email : "" };
});

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "./database.types";
import { destinoNoProxy, rotaComGuarda, type EstadoAcesso } from "@/lib/roteamento";

type Cliente = ReturnType<typeof createServerClient<Database>>;

// Mesma semântica de carregarAcesso, só com contagens. null se qualquer consulta falhar.
async function buscarEstado(supabase: Cliente, userId: string): Promise<EstadoAcesso | null> {
  const [perfil, grupo, rotina] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("id", userId),
    supabase
      .from("group_members")
      .select("user_id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("saiu_em", null),
    supabase.from("rotinas").select("user_id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  if (perfil.error || grupo.error || rotina.error) return null;
  return {
    logado: true,
    temPerfil: (perfil.count ?? 0) > 0,
    temGrupo: (grupo.count ?? 0) > 0,
    temRotina: (rotina.count ?? 0) > 0,
  };
}

export async function atualizarSessao(request: NextRequest): Promise<NextResponse> {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
          // Respostas com cookies de sessão não podem ser cacheadas por CDN/proxy.
          Object.entries(headers).forEach(([chave, valor]) =>
            supabaseResponse.headers.set(chave, valor),
          );
        },
      },
    },
  );

  // Não coloque código entre createServerClient e getClaims().
  const { data } = await supabase.auth.getClaims();

  // Guarda de acesso: redireciona na requisição, antes de renderizar (ver destinoFinal).
  const { pathname } = request.nextUrl;
  const metodo = request.method;
  if ((metodo === "GET" || metodo === "HEAD") && rotaComGuarda(pathname)) {
    const userId = data?.claims?.sub;
    const estado: EstadoAcesso | null = userId
      ? await buscarEstado(supabase, userId)
      : { logado: false, temPerfil: false, temGrupo: false, temRotina: false };
    // Erro de consulta: deixa seguir; a guarda da página trata.
    const destino = estado ? destinoNoProxy(metodo, pathname, estado) : null;
    if (destino) {
      const redirecionamento = NextResponse.redirect(new URL(destino, request.url));
      // Preserva a sessão renovada e os cabeçalhos anti-cache gravados pelo setAll.
      supabaseResponse.cookies.getAll().forEach((cookie) => redirecionamento.cookies.set(cookie));
      supabaseResponse.headers.forEach((valor, chave) => {
        if (chave.toLowerCase() === "set-cookie" || chave.toLowerCase().startsWith("x-middleware")) return;
        redirecionamento.headers.set(chave, valor);
      });
      return redirecionamento;
    }
  }

  return supabaseResponse;
}

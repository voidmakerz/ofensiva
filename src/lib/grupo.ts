import { cache } from "react";
import { redirect } from "next/navigation";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import type { Tables } from "@/lib/supabase/database.types";
import { buscarMeuPerfil, type Profile } from "@/lib/perfil";
import { buscarMinhaRotina } from "@/lib/rotina-servidor";
import { destinoFinal, destinoObrigatorio, type EstadoAcesso } from "@/lib/roteamento";

export type Group = Tables<"groups">;
export type Membro = Tables<"group_members">;

export type MeuGrupo = {
  grupo: Group;
  membros: (Membro & { perfil: Profile })[];
  souAdmin: boolean;
};

// Erro do banco não é "sem grupo": lança para o error.tsx em vez de mandar para /grupo.
function falhou(error: { message: string } | null, oque: string) {
  if (error) throw new Error(`Falha ao buscar ${oque}: ${error.message}`);
}

// Só considera membros ativos (saiu_em nulo). Retorna null se a pessoa não está em um grupo.
export const buscarMeuGrupo = cache(async (): Promise<MeuGrupo | null> => {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const supabase = await criarClienteServidor();

  const { data: minha, error: erroMinha } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("user_id", usuario.id)
    .is("saiu_em", null)
    .maybeSingle();
  falhou(erroMinha, "participação");
  if (!minha) return null;

  const { data: grupo, error: erroGrupo } = await supabase
    .from("groups")
    .select("*")
    .eq("id", minha.group_id)
    .maybeSingle();
  falhou(erroGrupo, "grupo");
  if (!grupo) return null;

  const { data: membros, error: erroMembros } = await supabase
    .from("group_members")
    .select("*")
    .eq("group_id", grupo.id)
    .is("saiu_em", null)
    .order("entrou_em", { ascending: true });
  falhou(erroMembros, "membros");
  const ativos = membros ?? [];

  const { data: perfis, error: erroPerfis } = await supabase
    .from("profiles")
    .select("*")
    .in(
      "id",
      ativos.map((m) => m.user_id),
    );
  falhou(erroPerfis, "perfis");
  const porId = new Map((perfis ?? []).map((p) => [p.id, p]));

  const comPerfil = ativos.flatMap((m) => {
    const perfil = porId.get(m.user_id);
    return perfil ? [{ ...m, perfil }] : [];
  });

  return {
    grupo,
    membros: comPerfil,
    souAdmin: ativos.some((m) => m.user_id === usuario.id && m.papel === "admin"),
  };
});

async function carregarAcesso() {
  const usuario = await usuarioAtual();
  const perfil = usuario ? await buscarMeuPerfil() : null;
  const meuGrupo = perfil ? await buscarMeuGrupo() : null;
  // Rotina só importa a quem já tem grupo. Pendente sem vigente (não ocorre na prática) conta como sem rotina.
  const rotina = meuGrupo ? await buscarMinhaRotina() : null;
  const estado: EstadoAcesso = {
    logado: !!usuario,
    temPerfil: !!perfil,
    temGrupo: !!meuGrupo,
    temRotina: !!rotina?.vigente || !!rotina?.pendente,
  };
  return { usuario, perfil, meuGrupo, estado };
}

// Guarda de página protegida: redireciona conforme destinoObrigatorio ou devolve o contexto.
export async function exigirAcesso(caminho: string) {
  const { usuario, perfil, meuGrupo, estado } = await carregarAcesso();
  const destino = destinoObrigatorio(estado, caminho);
  if (destino) redirect(destino);
  return { usuario: usuario!, perfil: perfil!, meuGrupo };
}

// Destino de um redirect de action, com a guarda já aplicada (ver destinoFinal).
export async function destinoAposAcao(caminho: string): Promise<string> {
  const { estado } = await carregarAcesso();
  return destinoFinal(estado, caminho);
}

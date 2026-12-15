import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { buscarMeuGrupo } from "@/lib/grupo";
import { urlFoto } from "@/lib/perfil";
import { resumirReacoes, type ResumoReacao } from "@/lib/reacoes";
import { podeContestar } from "@/lib/regras/contestacao";
import { pistasVisiveis, podeValidar, situacaoDoCheckin, type Pista, type SituacaoCheckin } from "@/lib/regras/validacao-foto";
import { COLUNAS_CHECKIN, type Checkin } from "@/lib/checkin-servidor";

export const TAMANHO_PAGINA = 20;

export type ItemFeed = Checkin & {
  // null = ex-membro (o perfil dele não é mais visível para o grupo)
  autor: { nome: string; fotoUrl: string | null } | null;
  fotoUrl: string | null;
  reacoes: ResumoReacao[];
  meu: boolean;
  situacao: SituacaoCheckin;
  pistas: Pista[];
  contestei: boolean;
  podeContestar: boolean;
  validei: boolean;
  podeValidar: boolean;
};

// Só aceita `antes` se for uma data parseável. Devolve o texto original (não reserializa)
// para não perder os microssegundos do criado_em e pular itens na paginação.
export function antesValido(antes?: string): string | null {
  if (!antes || Number.isNaN(Date.parse(antes))) return null;
  return antes;
}

export async function buscarFeed(antes?: string): Promise<ItemFeed[]> {
  const usuario = await usuarioAtual();
  if (!usuario) return [];
  const meu = await buscarMeuGrupo();
  if (!meu) return [];
  const supabase = await criarClienteServidor();

  let consulta = supabase
    .from("checkins")
    .select(COLUNAS_CHECKIN)
    .eq("group_id", meu.grupo.id)
    .order("criado_em", { ascending: false })
    .limit(TAMANHO_PAGINA);
  const limite = antesValido(antes);
  if (limite) consulta = consulta.lt("criado_em", limite);
  const { data: checkins, error } = await consulta;
  if (error) throw new Error(`Falha ao buscar o feed: ${error.message}`);
  const lista = checkins ?? [];
  if (lista.length === 0) return [];

  const ids = lista.map((c) => c.id);
  // A RLS de contestacoes só devolve as minhas: ninguém vê quem contestou.
  const [
    { data: reacoes, error: erroReacoes },
    { data: minhas, error: erroMinhas },
    { data: validadas, error: erroValidadas },
  ] = await Promise.all([
    supabase.from("reacoes").select("checkin_id, emoji, user_id").in("checkin_id", ids),
    supabase.from("contestacoes").select("checkin_id").eq("user_id", usuario.id).in("checkin_id", ids),
    supabase.from("validacoes").select("checkin_id").eq("user_id", usuario.id).in("checkin_id", ids),
  ]);
  if (erroValidadas) throw new Error(`Falha ao buscar validações: ${erroValidadas.message}`);
  const validei = new Set((validadas ?? []).map((v) => v.checkin_id));
  if (erroReacoes) throw new Error(`Falha ao buscar reações: ${erroReacoes.message}`);
  if (erroMinhas) throw new Error(`Falha ao buscar contestações: ${erroMinhas.message}`);
  const contestei = new Set((minhas ?? []).map((m) => m.checkin_id));
  const minhaEntrada = meu.membros.find((m) => m.user_id === usuario.id)?.entrou_em ?? null;
  const agora = new Date();
  const reacoesPorCheckin = new Map<string, { emoji: string; user_id: string }[]>();
  for (const r of reacoes ?? []) {
    const atuais = reacoesPorCheckin.get(r.checkin_id) ?? [];
    atuais.push(r);
    reacoesPorCheckin.set(r.checkin_id, atuais);
  }

  // Uma chamada em lote para todas as fotos da página; falha vira placeholder.
  const urls = new Map<string, string>();
  const paths = lista.map((c) => c.foto_path);
  const { data: assinadas } = await supabase.storage.from("checkins").createSignedUrls(paths, 3600);
  for (const a of assinadas ?? []) {
    if (!a.error && a.path && a.signedUrl) urls.set(a.path, a.signedUrl);
  }

  // Autores só dos membros ativos: perfis de ex-membros são invisíveis (RLS).
  const autores = new Map(
    await Promise.all(
      meu.membros.map(
        async (m) =>
          [
            m.user_id,
            { nome: m.perfil.nome, fotoUrl: await urlFoto(m.perfil.foto_path) },
          ] as const,
      ),
    ),
  );

  return lista.map((c) => ({
    ...c,
    autor: autores.get(c.user_id) ?? null,
    fotoUrl: urls.get(c.foto_path) ?? null,
    reacoes: resumirReacoes(reacoesPorCheckin.get(c.id) ?? [], usuario.id),
    meu: c.user_id === usuario.id,
    situacao: situacaoDoCheckin({ anulado: c.anulado, conta: c.conta === true, criadoEm: c.criado_em, agora }),
    pistas: pistasVisiveis(c),
    contestei: contestei.has(c.id),
    validei: validei.has(c.id),
    podeValidar: !c.anulado && podeValidar({
      meu: c.user_id === usuario.id,
      criadoEm: c.criado_em,
      minhaEntrada,
      jaValidei: validei.has(c.id),
      contestei: contestei.has(c.id),
      agora,
    }),
    podeContestar: !c.anulado && podeContestar({
      meu: c.user_id === usuario.id,
      criadoEm: c.criado_em,
      minhaEntrada,
      jaContestei: contestei.has(c.id),
      agora,
    }) && !validei.has(c.id),
  }));
}

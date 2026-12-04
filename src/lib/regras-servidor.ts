import { cache } from "react";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { dataLocalSP } from "@/lib/datas";
import { buscarMeuGrupo } from "@/lib/grupo";
import { modalidadeValida } from "@/lib/modalidades";
import { buscarMeuPerfil } from "@/lib/perfil";
import { calcularOfensivaGrupo, type EstadoGrupo, type MembroHist, type Periodo } from "@/lib/regras/grupo";
import { metaDaSemana, rotinaDaSemana, type RotinaHist } from "@/lib/regras/meta";
import { calcularOfensiva, type EstadoOfensiva } from "@/lib/regras/ofensiva";
import { recomendacaoDoDia, type Recomendacao } from "@/lib/regras/recomendacoes";
import { diaDaSemana, segundaDa, type DataISO } from "@/lib/regras/semana";

export type Painel = {
  hoje: DataISO;
  diasRotina: number[]; // rotina que vale nesta semana (1 = seg … 7 = dom)
  inicioDaContagem: DataISO | null; // 1º dia que conta nesta semana (null: semana não conta)
  feitosNaSemana: DataISO[]; // dias com check-in nesta semana
  treinouHoje: boolean;
  individual: EstadoOfensiva;
  grupo: EstadoGrupo;
  recomendacao: Recomendacao;
};

function falhou(error: { message: string } | null, oque: string) {
  if (error) throw new Error(`Falha ao buscar ${oque}: ${error.message}`);
}

// O PostgREST devolve no máximo max_rows linhas por consulta e corta o resto sem erro.
// O histórico cresce sem parar, então lê em páginas (com ordem estável) até acabar.
// TAMANHO_PAGINA precisa ser <= max_rows (1000 no local e no padrão da nuvem): uma página
// menor que o pedido é tratada como a última.
const TAMANHO_PAGINA = 1000;
async function todasAsLinhas<T>(
  pagina: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
  oque: string,
): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += TAMANHO_PAGINA) {
    const { data, error } = await pagina(de, de + TAMANHO_PAGINA - 1);
    falhou(error, oque);
    linhas.push(...(data ?? []));
    if (!data || data.length < TAMANHO_PAGINA) return linhas;
  }
}

function agrupar<T>(itens: T[], chave: (x: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const x of itens) {
    const k = chave(x);
    const lista = mapa.get(k);
    if (lista) lista.push(x);
    else mapa.set(k, [x]);
  }
  return mapa;
}

// Até a Fase 4 não há contestação nem pausa: todo check-in vale e nenhuma semana é pausada.
export const carregarPainel = cache(async (): Promise<Painel | null> => {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const [meu, perfil] = await Promise.all([buscarMeuGrupo(), buscarMeuPerfil()]);
  if (!meu || !perfil) return null;

  const supabase = await criarClienteServidor();
  const hoje = dataLocalSP(new Date());
  const grupoId = meu.grupo.id;
  // A RLS de rotinas já limita a leitura às minhas e às de quem é ou foi do meu grupo
  // (do ex-membro, só as que valiam até a saída).
  const [membros, rotinas, checkinsGrupo, meusCheckins] = await Promise.all([
    supabase.from("group_members").select("user_id, entrou_em, saiu_em").eq("group_id", grupoId),
    todasAsLinhas(
      (de, ate) => supabase.from("rotinas").select("user_id, dias, vale_a_partir_de").order("id").range(de, ate),
      "rotinas",
    ),
    todasAsLinhas(
      (de, ate) =>
        supabase.from("checkins").select("user_id, data_local").eq("group_id", grupoId).order("id").range(de, ate),
      "check-ins do grupo",
    ),
    todasAsLinhas(
      (de, ate) =>
        supabase.from("checkins").select("data_local").eq("user_id", usuario.id).order("id").range(de, ate),
      "meus check-ins",
    ),
  ]);
  falhou(membros.error, "membros do grupo");

  const rotinasPorUsuario = agrupar(rotinas, (r) => r.user_id);
  const checkinsPorUsuario = agrupar(checkinsGrupo, (c) => c.user_id);
  const rotinasDe = (id: string): RotinaHist[] =>
    (rotinasPorUsuario.get(id) ?? []).map((r) => ({ dias: r.dias, valeAPartirDe: r.vale_a_partir_de }));

  // Quem saiu e voltou tem mais de uma linha em group_members: vira uma pessoa com vários períodos.
  const historicos: MembroHist[] = [...agrupar(membros.data ?? [], (m) => m.user_id)].map(([id, linhas]) => ({
    periodos: linhas.map(
      (m): Periodo => ({
        entrouEm: dataLocalSP(new Date(m.entrou_em)),
        saiuEm: m.saiu_em ? dataLocalSP(new Date(m.saiu_em)) : null,
      }),
    ),
    rotinas: rotinasDe(id),
    checkinsValidos: (checkinsPorUsuario.get(id) ?? []).map((c) => c.data_local),
    pausas: [],
  }));

  const minhasRotinas = rotinasDe(usuario.id);
  const meusDias = meusCheckins.map((c) => c.data_local);
  const individual = calcularOfensiva({ rotinas: minhasRotinas, checkinsValidos: meusDias, pausas: [], hoje });
  const grupo = calcularOfensivaGrupo({ membros: historicos, hoje });

  const semana = segundaDa(hoje);
  const diasRotina = rotinaDaSemana(minhasRotinas, semana)?.dias ?? [];
  const inicioDaContagem = metaDaSemana(minhasRotinas, semana)?.inicio ?? null;
  const treinouHoje = meusDias.includes(hoje);
  const recomendacao = recomendacaoDoDia({
    hoje,
    diaDeRotina: inicioDaContagem !== null && hoje >= inicioDaContagem && diasRotina.includes(diaDaSemana(hoje)),
    treinouHoje,
    metaCumprida: individual.atual?.cumprida ?? false,
    semanaPausada: individual.atual?.pausada ?? false,
    modalidade: modalidadeValida(perfil.modalidade) ? perfil.modalidade : "outra",
  });

  return {
    hoje,
    diasRotina,
    inicioDaContagem,
    feitosNaSemana: meusDias.filter((d) => segundaDa(d) === semana).sort(),
    treinouHoje,
    individual,
    grupo,
    recomendacao,
  };
});

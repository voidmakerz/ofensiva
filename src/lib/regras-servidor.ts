import { cache } from "react";
import { situacaoDoCheckin } from "@/lib/regras/validacao-foto";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { dataLocalSP } from "@/lib/datas";
import { buscarMeuGrupo } from "@/lib/grupo";
import { modalidadeValida } from "@/lib/modalidades";
import { buscarMeuPerfil } from "@/lib/perfil";
import { calcularOfensivaGrupo, type EstadoGrupo, type MembroHist, type Periodo } from "@/lib/regras/grupo";
import { metaDaSemana, rotinaDaSemana, type RotinaHist } from "@/lib/regras/meta";
import { calcularOfensiva, type EstadoOfensiva } from "@/lib/regras/ofensiva";
import { ordenarRanking, pontosDoMembro, type LinhaRanking } from "@/lib/regras/pontos";
import { recomendacaoDoDia, type Recomendacao } from "@/lib/regras/recomendacoes";
import { diaDaSemana, segundaDa, semanaProvisoria, somarDias, type DataISO } from "@/lib/regras/semana";

export type Painel = {
  hoje: DataISO;
  diasRotina: number[]; // rotina que vale nesta semana (1 = seg … 7 = dom)
  inicioDaContagem: DataISO | null; // 1º dia que conta nesta semana (null: semana não conta)
  feitosNaSemana: DataISO[]; // dias com check-in nesta semana
  treinouHoje: boolean;
  aguardandoValidacao: number; // meus check-ins com foto suspeita ainda no prazo, sem validação
  diaDeRotina: boolean; // hoje é um dia marcado na rotina e a semana já conta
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

function periodo(m: { entrou_em: string; saiu_em: string | null }): Periodo {
  return {
    entrouEm: dataLocalSP(new Date(m.entrou_em)),
    saiuEm: m.saiu_em ? dataLocalSP(new Date(m.saiu_em)) : null,
  };
}

// Só entram os check-ins que valem: fora os anulados por contestação (seção 4.3) e as fotos
// suspeitas que ninguém validou. O banco calcula "conta" com a regra de checkinConta.
const vale = (c: { conta: boolean | null }) => c.conta === true;

// Tudo o que as regras precisam, lido uma vez por requisição (tela inicial, ranking, medalhas).
export const carregarHistorico = cache(async () => {
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const [meu, perfil] = await Promise.all([buscarMeuGrupo(), buscarMeuPerfil()]);
  if (!meu || !perfil) return null;

  const supabase = await criarClienteServidor();
  const hoje = dataLocalSP(new Date());
  const grupoId = meu.grupo.id;
  // A RLS de rotinas e de pausas já limita a leitura às minhas e às de quem é ou foi do
  // meu grupo (do ex-membro, só as que valiam até a saída).
  const [membros, minhasParticipacoes, rotinas, pausas, checkinsGrupo, meusCheckins] = await Promise.all([
    supabase.from("group_members").select("user_id, entrou_em, saiu_em").eq("group_id", grupoId),
    // Todas as minhas participações, em qualquer grupo: semana sem grupo conta como pausada (D1).
    supabase.from("group_members").select("entrou_em, saiu_em").eq("user_id", usuario.id),
    todasAsLinhas(
      (de, ate) => supabase.from("rotinas").select("user_id, dias, vale_a_partir_de").order("id").range(de, ate),
      "rotinas",
    ),
    todasAsLinhas(
      (de, ate) =>
        supabase.from("pausas").select("user_id, semana").is("cancelada_em", null).order("id").range(de, ate),
      "pausas",
    ),
    todasAsLinhas(
      (de, ate) =>
        supabase
          .from("checkins")
          .select("user_id, data_local, conta")
          .eq("group_id", grupoId).order("id").range(de, ate),
      "check-ins do grupo",
    ),
    todasAsLinhas(
      (de, ate) =>
        supabase
          .from("checkins")
          .select("data_local, conta, anulado, criado_em")
          .eq("user_id", usuario.id).order("id").range(de, ate),
      "meus check-ins",
    ),
  ]);
  falhou(membros.error, "membros do grupo");
  falhou(minhasParticipacoes.error, "minhas participações");

  const rotinasPorUsuario = agrupar(rotinas, (r) => r.user_id);
  const checkinsPorUsuario = agrupar(checkinsGrupo.filter(vale), (c) => c.user_id);
  const pausasPorUsuario = agrupar(pausas, (p) => p.user_id);
  const pausasDe = (id: string) => (pausasPorUsuario.get(id) ?? []).map((p) => p.semana);
  const rotinasDe = (id: string): RotinaHist[] =>
    (rotinasPorUsuario.get(id) ?? []).map((r) => ({ dias: r.dias, valeAPartirDe: r.vale_a_partir_de }));

  // Quem saiu e voltou tem mais de uma linha em group_members: vira uma pessoa com vários períodos.
  // Os períodos aqui são só deste grupo; para a ofensiva individual valem os de qualquer grupo.
  const historicos = new Map<string, MembroHist>(
    [...agrupar(membros.data ?? [], (m) => m.user_id)].map(([id, linhas]) => [
      id,
      {
        periodos: linhas.map(periodo),
        rotinas: rotinasDe(id),
        checkinsValidos: (checkinsPorUsuario.get(id) ?? []).map((c) => c.data_local),
        pausas: pausasDe(id),
      },
    ]),
  );

  const minhasRotinas = rotinasDe(usuario.id);
  const meusDias = meusCheckins.filter(vale).map((c) => c.data_local);
  const individual = calcularOfensiva({
    rotinas: minhasRotinas,
    checkinsValidos: meusDias,
    pausas: pausasDe(usuario.id),
    periodos: (minhasParticipacoes.data ?? []).map(periodo),
    hoje,
  });
  return { usuarioId: usuario.id, meu, perfil, hoje, historicos, minhasRotinas, meusCheckins, meusDias, individual };
});

export const carregarPainel = cache(async (): Promise<Painel | null> => {
  const h = await carregarHistorico();
  if (!h) return null;
  const { perfil, hoje, historicos, minhasRotinas, meusCheckins, meusDias, individual } = h;
  const grupo = calcularOfensivaGrupo({ membros: [...historicos.values()], hoje });

  const agora = new Date();
  const semana = segundaDa(hoje);
  const diasRotina = rotinaDaSemana(minhasRotinas, semana)?.dias ?? [];
  const inicioDaContagem = metaDaSemana(minhasRotinas, semana)?.inicio ?? null;
  // Um check-in anulado continua ocupando o dia: não dá para fazer outro.
  const treinouHoje = meusCheckins.some((c) => c.data_local === hoje);
  const diaDeRotina =
    inicioDaContagem !== null && hoje >= inicioDaContagem && diasRotina.includes(diaDaSemana(hoje));
  const recomendacao = recomendacaoDoDia({
    hoje,
    diaDeRotina,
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
    aguardandoValidacao: meusCheckins.filter(
      (c) => situacaoDoCheckin({ anulado: c.anulado, conta: c.conta === true, criadoEm: c.criado_em, agora }) === "aguardando",
    ).length,
    diaDeRotina,
    individual,
    grupo,
    recomendacao,
  };
});

export type Ranking = {
  mes: string; // 'YYYY-MM'
  // Segunda e terça: a semana passada ainda é provisória (contestações podem mudar os pontos).
  passadaProvisoria: boolean;
  linhas: (LinhaRanking & { posicao: number; eu: boolean })[];
};

// D6: só quem está no grupo agora; os pontos usam os check-ins feitos neste grupo e as semanas
// fora dele valem 0 (contam como pausadas).
export const carregarRanking = cache(async (): Promise<Ranking | null> => {
  const h = await carregarHistorico();
  if (!h) return null;
  const linhas = h.meu.membros.map((m): LinhaRanking => {
    const hist = h.historicos.get(m.user_id);
    const pontos = hist ? pontosDoMembro(hist, h.hoje) : { mes: 0, semana: null };
    return { id: m.user_id, nome: m.perfil.nome, ...pontos };
  });
  return {
    mes: h.hoje.slice(0, 7),
    passadaProvisoria: semanaProvisoria(somarDias(segundaDa(h.hoje), -7), h.hoje),
    linhas: ordenarRanking(linhas).map((l) => ({ ...l, eu: l.id === h.usuarioId })),
  };
});

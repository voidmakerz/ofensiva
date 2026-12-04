import { metaDaSemana, primeiraSegunda, type RotinaHist } from "./meta";
import { domingoDa, segundaDa, semanaProvisoria, semanasEntre, somarDias, type DataISO } from "./semana";

// Período num grupo, em data local. saiuEm null = ainda está no grupo.
export type Periodo = { entrouEm: DataISO; saiuEm: DataISO | null };

// Esteve em grupo em algum dia da semana que começa nesta segunda.
export function esteveEmGrupo(periodos: Periodo[], segunda: DataISO): boolean {
  const domingo = domingoDa(segunda);
  return periodos.some((p) => p.entrouEm <= domingo && (p.saiuEm === null || p.saiuEm >= segunda));
}

export type EntradaOfensiva = {
  rotinas: RotinaHist[];
  checkinsValidos: DataISO[]; // datas locais dos check-ins que valem (contestações já aplicadas)
  pausas: DataISO[]; // segundas das semanas pausadas (não canceladas)
  // Participações em qualquer grupo. Semana sem grupo nenhum conta como pausada (D1).
  // Sem a lista, toda semana conta.
  periodos?: Periodo[];
  hoje: DataISO;
};

export type SemanaAtual = {
  segunda: DataISO;
  meta: number;
  feitos: number;
  cumprida: boolean;
  pausada: boolean;
};

export type ResultadoSemana = SemanaAtual & {
  ofensiva: number; // depois de aplicar a semana
  escudos: number;
  usouEscudo: boolean;
  retorno: boolean;
};

export type EstadoOfensiva = {
  ofensiva: number;
  escudos: number;
  contadorEscudo: number;
  semanas: ResultadoSemana[]; // semanas fechadas, em ordem (sem a primeira semana ignorada)
  atual: SemanaAtual | null; // null quando a semana atual não conta (antes da rotina ou meta 0)
  ultimaFechada: (ResultadoSemana & { provisoria: boolean }) | null;
};

export const MAX_ESCUDOS = 2;
export const SEMANAS_POR_ESCUDO = 4;
const JANELA_RETORNO = 12;
export const PAUSAS_POR_ANO = 4;

export function contarPorSemana(datas: DataISO[]): Map<DataISO, number> {
  const porSemana = new Map<DataISO, number>();
  for (const d of new Set(datas)) {
    const s = segundaDa(d);
    porSemana.set(s, (porSemana.get(s) ?? 0) + 1);
  }
  return porSemana;
}

// Situação de uma semana a partir do histórico, sem aplicar ofensiva. null = semana não conta.
export function situacaoDaSemana(
  rotinas: RotinaHist[],
  porSemana: Map<DataISO, number>,
  pausas: Set<DataISO>,
  segunda: DataISO,
): SemanaAtual | null {
  const m = metaDaSemana(rotinas, segunda);
  if (!m) return null;
  const feitos = porSemana.get(segunda) ?? 0;
  return { segunda, meta: m.meta, feitos, cumprida: feitos >= m.meta, pausada: pausas.has(segunda) };
}

// Regras da seção 4.4, semana a semana, até a semana anterior à de hoje.
export function calcularOfensiva({ rotinas, checkinsValidos, pausas, periodos, hoje }: EntradaOfensiva): EstadoOfensiva {
  const estado: EstadoOfensiva = {
    ofensiva: 0,
    escudos: 0,
    contadorEscudo: 0,
    semanas: [],
    atual: null,
    ultimaFechada: null,
  };
  const inicio = primeiraSegunda(rotinas);
  if (!inicio) return estado;

  const porSemana = contarPorSemana(checkinsValidos);
  const pausadas = new Set(pausas.map(segundaDa));
  const semanaDeHoje = segundaDa(hoje);
  const situacao = (s: DataISO): SemanaAtual | null => {
    const sit = situacaoDaSemana(rotinas, porSemana, pausadas, s);
    if (sit && periodos && !esteveEmGrupo(periodos, s)) sit.pausada = true;
    return sit;
  };
  let perdaAnterior = 0; // N da ofensiva zerada na última semana não pausada (0 se não houve)
  let ultimoRetorno: DataISO | null = null;

  for (let s = inicio; s < semanaDeHoje; s = somarDias(s, 7)) {
    const sit = situacao(s);
    if (!sit) continue;
    let usouEscudo = false;
    let retorno = false;

    if (sit.pausada) {
      // Ignorada: não soma, não zera e não conta para escudo nem retorno.
    } else if (sit.cumprida) {
      const podeRetornar =
        perdaAnterior >= 2 && (ultimoRetorno === null || semanasEntre(ultimoRetorno, s) >= JANELA_RETORNO);
      if (podeRetornar) {
        estado.ofensiva = Math.floor(perdaAnterior / 2) + 1;
        ultimoRetorno = s;
        retorno = true;
      } else {
        estado.ofensiva += 1;
      }
      estado.contadorEscudo += 1;
      if (estado.contadorEscudo === SEMANAS_POR_ESCUDO) {
        estado.escudos = Math.min(MAX_ESCUDOS, estado.escudos + 1);
        estado.contadorEscudo = 0;
      }
      perdaAnterior = 0;
    } else if (estado.escudos > 0 && estado.ofensiva > 0) {
      estado.escudos -= 1;
      usouEscudo = true;
      perdaAnterior = 0;
    } else {
      perdaAnterior = estado.ofensiva;
      estado.ofensiva = 0;
      estado.contadorEscudo = 0;
    }

    estado.semanas.push({ ...sit, ofensiva: estado.ofensiva, escudos: estado.escudos, usouEscudo, retorno });
  }

  estado.atual = situacao(semanaDeHoje);
  const ultima = estado.semanas.at(-1);
  if (ultima && ultima.segunda === somarDias(semanaDeHoje, -7)) {
    estado.ultimaFechada = { ...ultima, provisoria: semanaProvisoria(ultima.segunda, hoje) };
  }
  return estado;
}

// Seção 4.5: semana atual ou futura, ainda não pausada, no máximo 4 por ano (ano do domingo).
// Qualquer dia vale pela semana inteira (segunda a domingo).
export function podePausar(pausas: DataISO[], dia: DataISO, hoje: DataISO): boolean {
  const segunda = segundaDa(dia);
  const semanas = new Set(pausas.map(segundaDa));
  if (segunda < segundaDa(hoje) || semanas.has(segunda)) return false;
  const ano = domingoDa(segunda).slice(0, 4);
  const noAno = [...semanas].filter((p) => domingoDa(p).slice(0, 4) === ano).length;
  return noAno < PAUSAS_POR_ANO;
}

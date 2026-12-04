import { primeiraSegunda, type RotinaHist } from "./meta";
import { contarPorSemana, esteveEmGrupo, situacaoDaSemana, type Periodo } from "./ofensiva";
import { segundaDa, somarDias, type DataISO } from "./semana";

export type { Periodo };

// Histórico de uma pessoa no grupo, inclusive de quem já saiu (ou saiu e voltou).
export type MembroHist = {
  periodos: Periodo[];
  rotinas: RotinaHist[];
  checkinsValidos: DataISO[]; // só os feitos neste grupo
  pausas: DataISO[];
};

export type ProgressoGrupo = { participantes: number; cumpriram: number; necessarios: number };
export type SemanaGrupo = ProgressoGrupo & { segunda: DataISO; contou: boolean; ofensiva: number };
export type EstadoGrupo = { ofensiva: number; semanas: SemanaGrupo[]; atual: ProgressoGrupo | null };

// max(1, floor(0,8 × participantes)), em inteiros para não errar por ponto flutuante.
export function minimoParaContar(participantes: number): number {
  return Math.max(1, Math.floor((participantes * 8) / 10));
}

type Preparado = MembroHist & { porSemana: Map<DataISO, number>; pausadas: Set<DataISO> };

// Participa quem esteve no grupo em algum dia da semana, tem meta > 0 e não pausou.
function progresso(membros: Preparado[], segunda: DataISO): ProgressoGrupo | null {
  let participantes = 0;
  let cumpriram = 0;
  for (const m of membros) {
    if (!esteveEmGrupo(m.periodos, segunda)) continue;
    const sit = situacaoDaSemana(m.rotinas, m.porSemana, m.pausadas, segunda);
    if (!sit || sit.pausada) continue;
    participantes += 1;
    if (sit.cumprida) cumpriram += 1;
  }
  return participantes > 0 ? { participantes, cumpriram, necessarios: minimoParaContar(participantes) } : null;
}

// Seção 4.6. Semana sem participantes é ignorada.
export function calcularOfensivaGrupo({ membros, hoje }: { membros: MembroHist[]; hoje: DataISO }): EstadoGrupo {
  const preparados: Preparado[] = membros.map((m) => ({
    ...m,
    porSemana: contarPorSemana(m.checkinsValidos),
    pausadas: new Set(m.pausas.map(segundaDa)),
  }));
  const estado: EstadoGrupo = { ofensiva: 0, semanas: [], atual: null };
  const inicios = membros.map((m) => primeiraSegunda(m.rotinas)).filter((s): s is DataISO => s !== null);
  if (inicios.length === 0) return estado;

  const semanaDeHoje = segundaDa(hoje);
  for (let s = inicios.reduce((a, b) => (a < b ? a : b)); s < semanaDeHoje; s = somarDias(s, 7)) {
    const p = progresso(preparados, s);
    if (!p) continue;
    const contou = p.cumpriram >= p.necessarios;
    estado.ofensiva = contou ? estado.ofensiva + 1 : 0;
    estado.semanas.push({ ...p, segunda: s, contou, ofensiva: estado.ofensiva });
  }
  estado.atual = progresso(preparados, semanaDeHoje);
  return estado;
}

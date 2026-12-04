import { domingoDa, type DataISO } from "./semana";

// Seção 4.8. Os códigos são os mesmos do check em public.medalhas.
export const MEDALHAS = [
  { codigo: "primeiro_checkin", titulo: "Primeiro check-in", icone: "📸", semanas: 0 },
  { codigo: "ofensiva_2", titulo: "2 semanas seguidas", icone: "🔥", semanas: 2 },
  { codigo: "ofensiva_4", titulo: "4 semanas seguidas", icone: "🔥", semanas: 4 },
  { codigo: "ofensiva_8", titulo: "8 semanas seguidas", icone: "🏅", semanas: 8 },
  { codigo: "ofensiva_12", titulo: "12 semanas seguidas", icone: "🏅", semanas: 12 },
  { codigo: "ofensiva_26", titulo: "Meio ano de ofensiva", icone: "🏆", semanas: 26 },
  { codigo: "ofensiva_52", titulo: "Um ano de ofensiva", icone: "🏆", semanas: 52 },
] as const;

export type CodigoMedalha = (typeof MEDALHAS)[number]["codigo"];

type SemanaFechada = { segunda: DataISO; ofensiva: number; pausada?: boolean };

// As de ofensiva saem quando a semana termina (mesmo provisória): basta uma semana fechada com
// ofensiva >= N. O servidor nunca apaga uma medalha já gravada.
export function medalhasConquistadas({
  fezCheckin,
  semanas,
}: {
  fezCheckin: boolean;
  semanas: SemanaFechada[];
}): CodigoMedalha[] {
  const maior = semanas.reduce((m, s) => Math.max(m, s.ofensiva), 0);
  return MEDALHAS.filter((m) => (m.semanas === 0 ? fezCheckin : maior >= m.semanas)).map((m) => m.codigo);
}

type RecompensaPendente = { id: string; semanas: number; criadoEm: DataISO; liberada: boolean };

// D5: libera quando a ofensiva atual chega a N (na hora, se já estiver lá). Também vale uma semana
// que terminou depois do cadastro com ofensiva >= N: a liberação é gravada quando a pessoa abre o
// app, e ela pode ter caído antes disso.
export function recompensasParaLiberar(
  recompensas: RecompensaPendente[],
  estado: { ofensiva: number; semanas: SemanaFechada[] },
): string[] {
  return recompensas
    .filter(
      (r) =>
        !r.liberada &&
        (estado.ofensiva >= r.semanas ||
          estado.semanas.some(
            (s) => !s.pausada && domingoDa(s.segunda) >= r.criadoEm && s.ofensiva >= r.semanas,
          )),
    )
    .map((r) => r.id);
}

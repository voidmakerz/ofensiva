// Funções puras: quem chama passa o "agora". Tudo no horário de São Paulo.
const FUSO = "America/Sao_Paulo";
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const formatoData = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const formatoHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// 'YYYY-MM-DD' no horário de São Paulo.
export function dataLocalSP(agora: Date): string {
  const p = Object.fromEntries(formatoData.formatToParts(agora).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

// '2026-12-07' -> 'seg, 07/12'
export function formatarDia(dataIso: string): string {
  const [a, m, d] = dataIso.split("-").map(Number);
  const dia = SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
  return `${dia}, ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
}

function diasEntre(deIso: string, ateIso: string): number {
  const t = (s: string) => {
    const [a, m, d] = s.split("-").map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((t(ateIso) - t(deIso)) / 86_400_000);
}

export function formatarMomento(iso: string, agora: Date): string {
  const quando = new Date(iso);
  const hora = formatoHora.format(quando);
  const dia = dataLocalSP(quando);
  const diff = diasEntre(dia, dataLocalSP(agora));
  if (diff === 0) return `Hoje às ${hora}`;
  if (diff === 1) return `Ontem às ${hora}`;
  const [, m, d] = dia.split("-");
  return `${d}/${m} às ${hora}`;
}

import { PRAZO_CONTESTACAO_MS } from "./contestacao";

// Validação da foto pelo grupo. Quem aplica é o banco (coluna gerada checkins.conta); esta é a
// regra de referência. Foto suspeita (marca de IA, outro dia ou sem dados da câmera) só conta
// depois que 1 colega valida; quem está sozinho no grupo (base 0) não depende de ninguém.
export function checkinConta({
  anulado,
  suspeito,
  validacoes,
  base,
}: {
  anulado: boolean;
  suspeito: boolean;
  validacoes: number;
  base: number;
}): boolean {
  if (anulado) return false;
  return !suspeito || validacoes > 0 || base <= 0;
}

export type SituacaoCheckin = "vale" | "contestado" | "aguardando" | "nao_validado";

// O prazo para validar é o mesmo da contestação (48h).
export function situacaoDoCheckin({
  anulado,
  conta,
  criadoEm,
  agora,
}: {
  anulado: boolean;
  conta: boolean;
  criadoEm: string;
  agora: Date;
}): SituacaoCheckin {
  if (anulado) return "contestado";
  if (conta) return "vale";
  return agora.getTime() <= Date.parse(criadoEm) + PRAZO_CONTESTACAO_MS ? "aguardando" : "nao_validado";
}

// Espelha as checagens da RPC validar_checkin (o banco continua sendo quem decide).
export function podeValidar({
  meu,
  criadoEm,
  minhaEntrada,
  jaValidei,
  contestei,
  agora,
}: {
  meu: boolean;
  criadoEm: string;
  minhaEntrada: string | null;
  jaValidei: boolean;
  contestei: boolean;
  agora: Date;
}): boolean {
  if (meu || jaValidei || contestei || minhaEntrada === null) return false;
  const criado = Date.parse(criadoEm);
  if (Date.parse(minhaEntrada) > criado) return false;
  return agora.getTime() <= criado + PRAZO_CONTESTACAO_MS;
}

// A data do EXIF é a hora do celular, sem fuso: 1 dia de diferença ainda é o mesmo treino
// (23h50 postado depois da meia-noite, viagem). Mesma regra da coluna checkins.suspeito.
export function fotoDeOutroDia(fotoData: string | null, dia: string): boolean {
  if (!fotoData) return false;
  return Math.abs(Date.parse(fotoData) - Date.parse(dia)) > 24 * 60 * 60 * 1000;
}

export type Pista = { tipo: "ok" | "alerta"; texto: string };

// O que o grupo vê sobre a foto. Check-ins de antes das pistas (origem null) não mostram nada.
export function pistasVisiveis(c: {
  foto_origem: string | null;
  foto_data: string | null;
  foto_sem_dados: boolean;
  foto_marca_ia: boolean;
  data_local: string;
}): Pista[] {
  const alertas: Pista[] = [];
  if (c.foto_marca_ia) alertas.push({ tipo: "alerta", texto: "Marca de imagem feita por IA" });
  if (c.foto_data && fotoDeOutroDia(c.foto_data, c.data_local)) {
    const [, mes, dia] = c.foto_data.split("-");
    alertas.push({ tipo: "alerta", texto: `Foto de outro dia (${dia}/${mes})` });
  }
  if (c.foto_sem_dados) alertas.push({ tipo: "alerta", texto: "Foto sem dados da câmera" });
  if (alertas.length > 0) return alertas;
  if (c.foto_origem === "camera") return [{ tipo: "ok", texto: "Tirada na hora" }];
  if (c.foto_data === c.data_local) return [{ tipo: "ok", texto: "Foto de hoje" }];
  return [];
}

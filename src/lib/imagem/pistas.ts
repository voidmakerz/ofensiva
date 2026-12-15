// Pistas sobre a origem da foto do check-in, lidas do arquivo original no celular (antes de
// comprimir, que apaga esses dados). Não bloqueiam nada: só ajudam o grupo a validar.
// Quem entende do assunto consegue apagar ou forjar esses dados; por isso o grupo decide.

export type LeituraFoto = {
  temExif: boolean; // dados que a câmera grava (marca, data...). Prints e imagens baixadas quase nunca têm.
  dataFoto: string | null; // 'YYYY-MM-DD' de quando a foto foi tirada, se o EXIF disser
  marcaIa: boolean; // etiqueta de imagem gerada ou editada por IA (C2PA / IPTC)
};

export type OrigemFoto = "camera" | "galeria";

export type PistasFoto = {
  origem: OrigemFoto;
  fotoData: string | null;
  semDados: boolean;
  marcaIa: boolean;
};

const ASSINATURA_EXIF = [0x45, 0x78, 0x69, 0x66, 0, 0]; // "Exif\0\0"
// "trainedAlgorithmicMedia" (IPTC) aparece no XMP e no manifesto C2PA de imagens de IA; sem o
// "t" inicial pega também "compositeWithTrainedAlgorithmicMedia" (foto editada por IA).
const MARCA_IA = [...'rainedAlgorithmicMedia'].map((c) => c.charCodeAt(0));

function acharBytes(dados: Uint8Array, padrao: number[], desde = 0): number {
  const primeiro = padrao[0];
  const fim = dados.length - padrao.length;
  for (let i = dados.indexOf(primeiro, desde); i !== -1 && i <= fim; i = dados.indexOf(primeiro, i + 1)) {
    let k = 1;
    while (k < padrao.length && dados[i + k] === padrao[k]) k++;
    if (k === padrao.length) return i;
  }
  return -1;
}

type Entrada = { tag: number; tipo: number; quantidade: number; valor: number; posicao: number };

// Lê as entradas de um IFD do TIFF. Lança se algo apontar para fora do bloco.
function lerIfd(v: DataView, inicio: number, le: boolean): Entrada[] {
  if (inicio < 8 || inicio + 2 > v.byteLength) throw new Error("ifd fora");
  const total = v.getUint16(inicio, le);
  if (total === 0 || total > 500 || inicio + 2 + total * 12 > v.byteLength) throw new Error("ifd inválido");
  const entradas: Entrada[] = [];
  for (let i = 0; i < total; i++) {
    const p = inicio + 2 + i * 12;
    entradas.push({
      tag: v.getUint16(p, le),
      tipo: v.getUint16(p + 2, le),
      quantidade: v.getUint32(p + 4, le),
      valor: v.getUint32(p + 8, le),
      posicao: p + 8,
    });
  }
  return entradas;
}

function lerTexto(v: DataView, e: Entrada): string | null {
  if (e.tipo !== 2 || e.quantidade === 0 || e.quantidade > 64) return null;
  const inicio = e.quantidade > 4 ? e.valor : e.posicao;
  if (inicio + e.quantidade > v.byteLength) return null;
  let texto = "";
  for (let i = 0; i < e.quantidade; i++) {
    const c = v.getUint8(inicio + i);
    if (c === 0) break;
    texto += String.fromCharCode(c);
  }
  return texto;
}

// 'YYYY-MM-DD' que existe de verdade no calendário (31/02 não passa), de 1990 até 2100.
// O banco recusaria uma data impossível e o check-in falharia: quem chama descarta antes.
export function dataIsoValida(texto: string): boolean {
  const m = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (ano < 1990 || ano > 2100) return false;
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return d.getUTCFullYear() === ano && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

// "2026:12:11 07:30:00" -> "2026-12-11"
function dataDoExif(texto: string | null): string | null {
  const m = texto?.match(/^(\d{4}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  return dataIsoValida(iso) ? iso : null;
}

// Devolve a data do EXIF ('' se não tem data) ou null se o bloco não é um TIFF válido.
function lerTiff(dados: Uint8Array, inicio: number): string | null {
  const v = new DataView(dados.buffer, dados.byteOffset + inicio, dados.length - inicio);
  if (v.byteLength < 8) return null;
  const ordem = v.getUint16(0, false);
  if (ordem !== 0x4949 && ordem !== 0x4d4d) return null;
  const le = ordem === 0x4949;
  if (v.getUint16(2, le) !== 42) return null;
  try {
    const ifd0 = lerIfd(v, v.getUint32(4, le), le);
    let data: string | null = null;
    const ponteiro = ifd0.find((e) => e.tag === 0x8769);
    if (ponteiro) {
      try {
        const original = lerIfd(v, ponteiro.valor, le).find((e) => e.tag === 0x9003);
        if (original) data = dataDoExif(lerTexto(v, original));
      } catch {
        // IFD do EXIF quebrado: fica a data do IFD0, se houver
      }
    }
    if (!data) {
      const geral = ifd0.find((e) => e.tag === 0x0132);
      if (geral) data = dataDoExif(lerTexto(v, geral));
    }
    return data ?? "";
  } catch {
    return null;
  }
}

export function lerPistas(dados: Uint8Array): LeituraFoto {
  const marcaIa = acharBytes(dados, MARCA_IA) !== -1;
  // JPEG e HEIC guardam o EXIF depois da assinatura "Exif\0\0"; fica com o primeiro que for válido.
  for (let i = acharBytes(dados, ASSINATURA_EXIF); i !== -1; i = acharBytes(dados, ASSINATURA_EXIF, i + 1)) {
    const data = lerTiff(dados, i + ASSINATURA_EXIF.length);
    if (data !== null) return { temExif: true, dataFoto: data || null, marcaIa };
  }
  return { temExif: false, dataFoto: null, marcaIa };
}

// Arquivo velho escolhido em "Tirar foto" (no computador o botão abre os arquivos) não conta
// como tirado na hora.
const TIRADA_NA_HORA_MS = 10 * 60 * 1000;

export function classificarPistas({
  origem,
  leitura,
  modificadaEm,
  agora,
}: {
  origem: OrigemFoto;
  leitura: LeituraFoto | null;
  modificadaEm: number;
  agora: Date;
}): PistasFoto {
  if (!leitura) return { origem, fotoData: null, semDados: false, marcaIa: false };
  const recente = agora.getTime() - modificadaEm <= TIRADA_NA_HORA_MS;
  return {
    origem,
    fotoData: leitura.dataFoto,
    // A galeria do iPhone marca qualquer foto como modificada agora: lá só o EXIF serve.
    semDados: !leitura.temExif && (origem === "galeria" || !recente),
    marcaIa: leitura.marcaIa,
  };
}

// EXIF, XMP e C2PA ficam no começo do JPEG e do HEIC; no PNG a marca pode vir no fim. Em arquivo
// grande lê só as pontas, para não ter duas cópias inteiras da foto na memória do celular.
const INICIO = 2 * 1024 * 1024;
const FIM = 512 * 1024;

export async function lerPistasDoArquivo(arquivo: Blob): Promise<LeituraFoto | null> {
  try {
    if (arquivo.size <= INICIO + FIM) return lerPistas(new Uint8Array(await arquivo.arrayBuffer()));
    const [comeco, final] = await Promise.all([
      arquivo.slice(0, INICIO).arrayBuffer(),
      arquivo.slice(arquivo.size - FIM).arrayBuffer(),
    ]);
    const dados = new Uint8Array(INICIO + FIM);
    dados.set(new Uint8Array(comeco), 0);
    dados.set(new Uint8Array(final), INICIO);
    return lerPistas(dados);
  } catch {
    return null;
  }
}

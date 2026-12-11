// Partes puras do preparo de fotos (testáveis fora do navegador).

export type TipoImagem = "avatar" | "checkin";

export type FormatoImagem = "jpeg" | "png" | "gif" | "bmp" | "webp" | "heic" | "avif" | "desconhecido";

export type CodigoErroFoto = "formato" | "leitura" | "tamanho" | "envio";

// Tamanho final da foto enviada. O bucket aceita até 1 MB; o alvo fica bem abaixo.
export const LIMITES: Record<TipoImagem, { lado: number; bytes: number }> = {
  avatar: { lado: 512, bytes: 100 * 1024 },
  checkin: { lado: 1280, bytes: 200 * 1024 },
};

// Qualidades JPEG tentadas em ordem até a foto caber no alvo.
export const QUALIDADES = [0.85, 0.75, 0.65, 0.55, 0.45] as const;

const MARCAS_HEIC = new Set(["heic", "heix", "hevc", "hevx", "heim", "heis", "hevm", "hevs"]);
const MARCAS_AVIF = new Set(["avif", "avis"]);

function texto(b: Uint8Array, inicio: number, fim: number): string {
  return String.fromCharCode(...b.subarray(inicio, fim));
}

// Detecta o formato pelos primeiros bytes. Não confia no tipo informado pelo navegador:
// no Android, algumas galerias entregam o arquivo sem tipo nenhum.
export function detectarFormato(b: Uint8Array): FormatoImagem {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && b[0] === 0x89 && texto(b, 1, 4) === "PNG") return "png";
  if (b.length >= 4 && texto(b, 0, 4) === "GIF8") return "gif";
  if (b.length >= 2 && texto(b, 0, 2) === "BM") return "bmp";
  if (b.length >= 12 && texto(b, 0, 4) === "RIFF" && texto(b, 8, 12) === "WEBP") return "webp";

  // HEIF/AVIF: caixa "ftyp" com a marca principal e as compatíveis.
  if (b.length >= 12 && texto(b, 4, 8) === "ftyp") {
    const tamanho = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
    const fim = Math.min(b.length, tamanho > 0 ? tamanho : b.length);
    const marcas = [texto(b, 8, 12)];
    for (let i = 16; i + 4 <= fim; i += 4) marcas.push(texto(b, i, i + 4));
    if (marcas.some((m) => MARCAS_AVIF.has(m))) return "avif";
    if (marcas.some((m) => MARCAS_HEIC.has(m))) return "heic";
  }
  return "desconhecido";
}

// Reduz o lado maior até o limite, mantendo a proporção; nunca aumenta.
export function medidaAlvo(largura: number, altura: number, maximo: number): { largura: number; altura: number } {
  const escala = Math.min(1, maximo / Math.max(largura, altura));
  return {
    largura: Math.max(1, Math.round(largura * escala)),
    altura: Math.max(1, Math.round(altura * escala)),
  };
}

export function mensagemErroFoto(codigo: CodigoErroFoto): string {
  switch (codigo) {
    case "formato":
      return "Esse formato de foto não abriu neste celular. Tente outra foto ou use \"Tirar foto\".";
    case "leitura":
      return "Não deu para ler essa foto. Se ela está só na nuvem, baixe para o celular e tente de novo.";
    case "tamanho":
      return "Essa foto ficou grande demais mesmo comprimida. Tente outra foto.";
    case "envio":
      return "A foto não subiu. Confira sua internet e toque em enviar de novo.";
  }
}

export class ErroFoto extends Error {
  constructor(readonly codigo: CodigoErroFoto) {
    super(mensagemErroFoto(codigo));
    this.name = "ErroFoto";
  }
}

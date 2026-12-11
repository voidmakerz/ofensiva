import { detectarFormato, ErroFoto, LIMITES, medidaAlvo, QUALIDADES, type TipoImagem } from "./formato";

export type { TipoImagem } from "./formato";

// Prepara a foto no navegador: lê qualquer formato que o aparelho abra (e HEIC mesmo onde ele não
// abre), corrige a rotação e gera um JPEG pequeno. Erros saem como ErroFoto, com mensagem para a pessoa.

type Imagem = { fonte: CanvasImageSource; largura: number; altura: number; liberar: () => void };

async function lerCabecalho(arquivo: Blob): Promise<Uint8Array> {
  try {
    return new Uint8Array(await arquivo.slice(0, 64).arrayBuffer());
  } catch {
    // Arquivo que está só na nuvem (Google Fotos, iCloud) ou que sumiu do aparelho.
    throw new ErroFoto("leitura");
  }
}

async function abrirComBitmap(blob: Blob): Promise<Imagem> {
  const bitmap = await createImageBitmap(blob, { imageOrientation: "from-image" });
  return { fonte: bitmap, largura: bitmap.width, altura: bitmap.height, liberar: () => bitmap.close() };
}

async function abrirComImg(blob: Blob): Promise<Imagem> {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
  return { fonte: img, largura: img.naturalWidth, altura: img.naturalHeight, liberar: () => URL.revokeObjectURL(url) };
}

// createImageBitmap primeiro; navegadores antigos caem no <img> (que também respeita a rotação).
async function abrir(blob: Blob): Promise<Imagem> {
  try {
    return await abrirComBitmap(blob);
  } catch {
    return abrirComImg(blob);
  }
}

async function converterHeic(arquivo: Blob): Promise<Blob> {
  // Carregado só quando precisa: o conversor é grande.
  const { heicTo } = await import("heic-to/csp");
  return heicTo({ blob: arquivo, type: "image/jpeg", quality: 0.92 });
}

function paraJpeg(canvas: HTMLCanvasElement, qualidade: number): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, "image/jpeg", qualidade));
}

async function gerarJpeg(imagem: Imagem, tipo: TipoImagem): Promise<Blob> {
  const { lado, bytes } = LIMITES[tipo];
  const canvas = document.createElement("canvas");
  let ladoAtual = lado;
  let ultimo: Blob | null = null;

  // Até 3 reduções de medida; em cada uma, qualidades decrescentes até caber no alvo.
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const { largura, altura } = medidaAlvo(imagem.largura, imagem.altura, ladoAtual);
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ErroFoto("formato");
    ctx.fillStyle = "#ffffff"; // PNG com fundo transparente não fica preto no JPEG
    ctx.fillRect(0, 0, largura, altura);
    ctx.drawImage(imagem.fonte, 0, 0, largura, altura);
    for (const q of QUALIDADES) {
      ultimo = await paraJpeg(canvas, q);
      if (ultimo && ultimo.size <= bytes) return ultimo;
    }
    ladoAtual = Math.round(ladoAtual * 0.8);
  }
  // Acima do alvo, mas ainda bem abaixo do limite do bucket (1 MB): serve.
  if (ultimo && ultimo.size <= 900 * 1024) return ultimo;
  throw new ErroFoto("tamanho");
}

export async function comprimirImagem(arquivo: Blob, tipo: TipoImagem): Promise<Blob> {
  const formato = detectarFormato(await lerCabecalho(arquivo));

  let imagem: Imagem;
  try {
    imagem = await abrir(arquivo);
  } catch {
    // O Chrome não abre HEIC (Samsung com "fotos de alta eficiência"); o Safari abre.
    if (formato !== "heic") throw new ErroFoto("formato");
    try {
      imagem = await abrir(await converterHeic(arquivo));
    } catch {
      throw new ErroFoto("formato");
    }
  }

  try {
    return await gerarJpeg(imagem, tipo);
  } finally {
    imagem.liberar();
  }
}

import imageCompression from "browser-image-compression";

export type TipoImagem = "avatar" | "checkin";

export function opcoesCompressao(tipo: TipoImagem): {
  maxWidthOrHeight: number;
  maxSizeMB: number;
  fileType: "image/jpeg";
  useWebWorker: true;
} {
  return {
    maxWidthOrHeight: tipo === "avatar" ? 512 : 1280,
    maxSizeMB: tipo === "avatar" ? 0.1 : 0.2,
    fileType: "image/jpeg",
    useWebWorker: true,
  };
}

export async function comprimirImagem(arquivo: File, tipo: TipoImagem): Promise<File> {
  return imageCompression(arquivo, opcoesCompressao(tipo));
}

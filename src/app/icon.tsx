import { desenharIcone } from "./_icone";

export const contentType = "image/png";

// /icon/192 e /icon/512, usados também no manifest.
export function generateImageMetadata() {
  return [
    { id: "192", size: { width: 192, height: 192 }, contentType },
    { id: "512", size: { width: 512, height: 512 }, contentType },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return desenharIcone(Number(await id) === 512 ? 512 : 192);
}

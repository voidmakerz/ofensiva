// Sem imports de servidor: usado pelo aviso de instalar na tela inicial.
export type ComoInstalar = "nada" | "botao" | "ios" | "menu";

// iPadOS se apresenta como Mac; a diferença é a tela de toque.
export function ehIos(ua: string, toques: number): boolean {
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && toques > 1);
}

// Qual ajuda mostrar: o botão do navegador (Chrome/Edge/Samsung), o passo a passo do Safari no
// iPhone, ou o menu do navegador no Android quando o botão não aparece.
export function comoInstalar({
  ua,
  toques,
  instalado,
  temPrompt,
}: {
  ua: string;
  toques: number;
  instalado: boolean;
  temPrompt: boolean;
}): ComoInstalar {
  if (instalado) return "nada";
  if (temPrompt) return "botao";
  if (ehIos(ua, toques)) return "ios";
  if (/Android/.test(ua)) return "menu";
  return "nada";
}

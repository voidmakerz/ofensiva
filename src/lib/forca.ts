// Sem imports de servidor: usado também por componentes de cliente.

export const MAX_RESPOSTA = 140;

export type MensagemPush = { titulo: string; corpo: string; url: string };

// Seção 4.9: compartilhar no WhatsApp com texto pronto e o link do app.
export function linkWhatsApp(urlApp: string): string {
  const texto = `Tô desanimado(a) hoje. Me dá uma força pra treinar? Bora junto no Ofensiva: ${urlApp}`;
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}

export function mensagemPedido(nome: string): MensagemPush {
  return {
    titulo: `${nome} pediu força 💪`,
    corpo: "Tá desanimada(o) hoje. Manda uma mensagem curta para dar um gás!",
    url: "/",
  };
}

export function mensagemResposta(nome: string, texto: string): MensagemPush {
  return { titulo: `${nome} te deu força`, corpo: texto, url: "/" };
}

// Mesma regra de public.endpoint_push_valido: o servidor só faz POST para serviços de push.
const ENDPOINT =
  /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\//;

export function endpointPushValido(endpoint: string): boolean {
  return endpoint.length <= 1000 && ENDPOINT.test(endpoint);
}

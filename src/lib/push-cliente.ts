// Só no navegador: helpers do service worker e da inscrição de push.

export function chaveEmBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const bruto = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(bruto.length));
  for (let i = 0; i < bruto.length; i++) bytes[i] = bruto.charCodeAt(i);
  return bytes;
}

// A inscrição foi feita com esta chave VAPID? (se a chave mudar, ela precisa ser refeita)
export function mesmaChave(inscricao: PushSubscription, chave: string): boolean {
  const atual = inscricao.options.applicationServerKey;
  if (!atual) return false;
  const a = new Uint8Array(atual);
  const b = chaveEmBytes(chave);
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

export function registrarServiceWorker() {
  return navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
}

// Inscrição já existente neste navegador, sem registrar o service worker.
export async function inscricaoExistente(): Promise<PushSubscription | null> {
  if (!("serviceWorker" in navigator)) return null;
  const registro = await navigator.serviceWorker.getRegistration("/");
  return (await registro?.pushManager.getSubscription()) ?? null;
}

import "server-only";
import { sendNotification, WebPushError } from "web-push";
import { endpointPushValido, type MensagemPush } from "@/lib/forca";
import { clienteAdmin } from "@/lib/supabase/admin";

// D9: push só para o pedido de força (colegas) e para cada resposta (quem pediu).
// As inscrições dos colegas só são legíveis com a chave secreta (a RLS mostra só as próprias).
// Nunca lança: o push é um extra e roda depois da resposta (after()); falhas vão para o log.
export async function enviarPush(destinatarios: string[], mensagem: MensagemPush): Promise<void> {
  if (destinatarios.length === 0) return;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) {
    console.error("[push] Chaves VAPID não configuradas: nenhum push enviado.");
    return;
  }
  try {
    const admin = clienteAdmin();
    const { data, error } = await admin
      .from("push_inscricoes")
      .select("endpoint, p256dh, auth")
      .in("user_id", destinatarios);
    if (error) throw new Error(error.message);

    const payload = JSON.stringify(mensagem);
    const expiradas: string[] = [];
    await Promise.all(
      data
        .filter((i) => endpointPushValido(i.endpoint))
        .map(async (i) => {
          try {
            await sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, payload, {
              vapidDetails: { subject, publicKey, privateKey },
              TTL: 24 * 60 * 60,
              timeout: 10_000,
            });
          } catch (e) {
            // 404/410: a inscrição expirou ou foi cancelada no navegador.
            if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
              expiradas.push(i.endpoint);
            } else {
              console.error("[push] Falha ao enviar:", e instanceof Error ? e.message : e);
            }
          }
        }),
    );
    if (expiradas.length > 0) {
      const { error: erroApagar } = await admin.from("push_inscricoes").delete().in("endpoint", expiradas);
      if (erroApagar) throw new Error(erroApagar.message);
    }
  } catch (e) {
    console.error("[push] Falha:", e instanceof Error ? e.message : e);
  }
}

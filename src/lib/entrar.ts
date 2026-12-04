import { normalizarEmail } from "@/lib/validacao";

export type EstadoEntrar = {
  etapa: "email" | "codigo";
  email: string;
  erro: string | null;
  aviso: string | null;
};

// Cookie httpOnly com o e-mail que aguarda o código: a etapa do código sobrevive a refresh,
// remontagem e recarga da página (o PWA instalado não tem botão de recarregar).
export const COOKIE_EMAIL_PENDENTE = "ofensiva_email_pendente";
// Mesma validade do código (auth.email.otp_expiry = 3600 s em supabase/config.jsonc).
export const VALIDADE_EMAIL_PENDENTE = 60 * 60;

export function estadoInicialEntrar(emailPendente: string | null | undefined): EstadoEntrar {
  const email = normalizarEmail(emailPendente ?? "");
  return email
    ? { etapa: "codigo", email, erro: null, aviso: null }
    : { etapa: "email", email: "", erro: null, aviso: null };
}

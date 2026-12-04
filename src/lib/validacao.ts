const ALFABETO_CONVITE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizarEmail(s: string): string | null {
  const email = s.trim().toLowerCase();
  return REGEX_EMAIL.test(email) ? email : null;
}

export function normalizarCodigoLogin(s: string): string | null {
  const codigo = s.replace(/\s/g, "");
  return /^\d{6,8}$/.test(codigo) ? codigo : null;
}

export function normalizarCodigoConvite(s: string): string | null {
  const codigo = s.replace(/[\s-]/g, "").toUpperCase();
  if (codigo.length !== 6) return null;
  for (const c of codigo) {
    if (!ALFABETO_CONVITE.includes(c)) return null;
  }
  return codigo;
}

export function formatarCodigoConvite(c: string): string {
  return `${c.slice(0, 3)}-${c.slice(3)}`;
}

export function validarNome(s: string): string | null {
  const nome = s.trim();
  return nome.length >= 1 && nome.length <= 40 ? nome : null;
}

export function caminhoSeguro(s: string | null | undefined): string {
  if (!s || !s.startsWith("/") || s.startsWith("//") || s.includes("\\"))
    return "/";
  if (/[\u0000-\u001f]/.test(s)) return "/";
  return s;
}

export function ehUuid(s: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    s,
  );
}

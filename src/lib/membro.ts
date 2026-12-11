import { criarClienteServidor } from "@/lib/supabase/servidor";
import { COLUNAS_CHECKIN, type Checkin } from "@/lib/checkin-servidor";
import { urlFoto } from "@/lib/perfil";
import { calcularOfensiva, type EstadoOfensiva } from "@/lib/regras/ofensiva";
import { pontosDoMembro } from "@/lib/regras/pontos";
import { carregarHistorico } from "@/lib/regras-servidor";
import { ehUuid } from "@/lib/validacao";

export const CHECKINS_NO_PERFIL = 9;

export type PerfilMembro = {
  id: string;
  nome: string;
  modalidade: string;
  fotoUrl: string | null;
  admin: boolean;
  eu: boolean;
  entrouEm: string;
  ofensiva: Pick<EstadoOfensiva, "ofensiva" | "escudos">;
  pontosMes: number;
  checkins: (Checkin & { fotoUrl: string | null })[];
};

// Perfil de quem está no meu grupo agora. Ex-membros e outros grupos: null (a RLS também barra).
export async function carregarMembro(id: string): Promise<PerfilMembro | null> {
  if (!ehUuid(id)) return null;
  const h = await carregarHistorico();
  if (!h) return null;
  const membro = h.meu.membros.find((m) => m.user_id === id);
  if (!membro) return null;

  const eu = id === h.usuarioId;
  const hist = h.historicos.get(id);
  // A minha ofensiva conta todos os meus grupos; a dos outros, só o que dá para ver deste grupo.
  const estado = eu ? h.individual : hist ? calcularOfensiva({ ...hist, hoje: h.hoje }) : null;
  const pontos = hist ? pontosDoMembro(hist, h.hoje) : { mes: 0 };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("checkins")
    .select(COLUNAS_CHECKIN)
    .eq("user_id", id)
    .eq("group_id", h.meu.grupo.id)
    .order("criado_em", { ascending: false })
    .limit(CHECKINS_NO_PERFIL);
  if (error) throw new Error(`Falha ao buscar os check-ins do membro: ${error.message}`);
  const lista = data ?? [];

  const urls = new Map<string, string>();
  if (lista.length > 0) {
    const { data: assinadas } = await supabase.storage
      .from("checkins")
      .createSignedUrls(lista.map((c) => c.foto_path), 3600);
    for (const a of assinadas ?? []) {
      if (!a.error && a.path && a.signedUrl) urls.set(a.path, a.signedUrl);
    }
  }

  return {
    id,
    nome: membro.perfil.nome,
    modalidade: membro.perfil.modalidade,
    fotoUrl: await urlFoto(membro.perfil.foto_path),
    admin: membro.papel === "admin",
    eu,
    entrouEm: membro.entrou_em,
    ofensiva: { ofensiva: estado?.ofensiva ?? 0, escudos: estado?.escudos ?? 0 },
    pontosMes: pontos.mes,
    checkins: lista.map((c) => ({ ...c, fotoUrl: urls.get(c.foto_path) ?? null })),
  };
}

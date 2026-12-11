"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor, usuarioAtual } from "@/lib/supabase/servidor";
import { mensagemDeErro } from "@/lib/erros";
import { ehUuid, validarNome } from "@/lib/validacao";

export type EstadoAcao = { erro: string | null };

export async function sairDoGrupo(): Promise<EstadoAcao> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("sair_do_grupo");
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  redirect("/grupo");
}

async function acaoSobreMembro(
  rpc: "remover_membro" | "transferir_admin",
  formData: FormData,
): Promise<EstadoAcao> {
  const userId = String(formData.get("userId") ?? "");
  if (!ehUuid(userId))
    return { erro: mensagemDeErro({ message: "membro_invalido" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(rpc, { p_user_id: userId });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  return { erro: null };
}

export async function removerMembro(
  _anterior: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  return acaoSobreMembro("remover_membro", formData);
}

export async function transferirAdmin(
  _anterior: EstadoAcao,
  formData: FormData,
): Promise<EstadoAcao> {
  return acaoSobreMembro("transferir_admin", formData);
}

export async function gerarNovoCodigo(): Promise<EstadoAcao> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("gerar_novo_codigo");
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  return { erro: null };
}

export async function renomearGrupo(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  const nome = validarNome(String(formData.get("nome") ?? ""));
  if (!nome) return { erro: mensagemDeErro({ message: "nome_invalido" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("renomear_grupo", { p_nome: nome });
  if (error) return { erro: mensagemDeErro(error) };
  // O nome aparece no início, no ranking e no convite.
  revalidatePath("/", "layout");
  return { erro: null };
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;

async function acaoSobrePausa(rpc: "pausar" | "cancelar_pausa", formData: FormData): Promise<EstadoAcao> {
  const semana = String(formData.get("semana") ?? "");
  if (!DATA.test(semana)) return { erro: mensagemDeErro({ message: "semana_invalida" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(rpc, { p_semana: semana });
  if (error) return { erro: mensagemDeErro(error) };
  revalidatePath("/perfil");
  revalidatePath("/");
  return { erro: null };
}

export async function pausarSemana(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  return acaoSobrePausa("pausar", formData);
}

export async function cancelarPausa(_anterior: EstadoAcao, formData: FormData): Promise<EstadoAcao> {
  return acaoSobrePausa("cancelar_pausa", formData);
}

// Push: o navegador manda a inscrição dele; o banco confere o endereço (endpoint_push_valido).
export async function salvarInscricaoPush(inscricao: {
  endpoint: unknown;
  p256dh: unknown;
  auth: unknown;
}): Promise<EstadoAcao> {
  const { endpoint, p256dh, auth } = inscricao ?? {};
  if (typeof endpoint !== "string" || typeof p256dh !== "string" || typeof auth !== "string") {
    return { erro: mensagemDeErro({ message: "inscricao_invalida" }) };
  }
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_inscricao_push", {
    p_endpoint: endpoint,
    p_p256dh: p256dh,
    p_auth: auth,
  });
  if (error) return { erro: mensagemDeErro(error) };
  return { erro: null };
}

export async function removerInscricaoPush(endpoint: unknown): Promise<EstadoAcao> {
  if (typeof endpoint !== "string") return { erro: mensagemDeErro({ message: "inscricao_invalida" }) };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("remover_inscricao_push", { p_endpoint: endpoint });
  if (error) return { erro: mensagemDeErro(error) };
  return { erro: null };
}

// A inscrição deste navegador é da conta logada? (a RLS só mostra as próprias linhas)
export async function inscricaoEhMinha(endpoint: unknown): Promise<boolean> {
  if (typeof endpoint !== "string") return false;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.from("push_inscricoes").select("id").eq("endpoint", endpoint).maybeSingle();
  return !error && data !== null;
}

// LGPD: apaga a conta e tudo da pessoa. O banco confere a regra do admin; o Auth apaga o usuário
// (os dados saem em cascata) e depois as pastas dela no Storage são esvaziadas, inclusive fotos
// antigas ou órfãs que nenhuma linha cita. O id é sempre o da sessão.
export async function excluirConta(): Promise<EstadoAcao> {
  const usuario = await usuarioAtual();
  if (!usuario) return { erro: mensagemDeErro({ message: "nao_autenticado" }) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("preparar_exclusao_conta");
  if (error) return { erro: mensagemDeErro(error) };
  // Grupos por onde a pessoa passou: as fotos de check-in ficam em {grupo}/{usuário}/.
  const { data: participacoes, error: erroGrupos } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("user_id", usuario.id);
  if (erroGrupos) return { erro: mensagemDeErro(erroGrupos) };

  const admin = clienteAdmin();
  const { error: erroAuth } = await admin.auth.admin.deleteUser(usuario.id);
  if (erroAuth) return { erro: "Não deu para excluir a conta agora. Tente de novo em instantes." };

  const pastas = [
    { bucket: "avatares", pasta: usuario.id },
    ...[...new Set((participacoes ?? []).map((p) => p.group_id))].map((g) => ({
      bucket: "checkins",
      pasta: `${g}/${usuario.id}`,
    })),
  ];
  for (const { bucket, pasta } of pastas) {
    await esvaziarPasta(bucket, pasta);
  }

  // A sessão já não vale mais; limpa os cookies deste aparelho.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/entrar");
}

// Melhor esforço: a conta já foi apagada; uma falha aqui só deixa arquivos privados para trás.
async function esvaziarPasta(bucket: string, pasta: string) {
  const armazenamento = clienteAdmin().storage.from(bucket);
  for (let tentativas = 0; tentativas < 50; tentativas++) {
    const { data, error } = await armazenamento.list(pasta, { limit: 100 });
    if (error || !data || data.length === 0) {
      if (error) console.error(`Falha ao listar ${bucket}/${pasta}:`, error.message);
      return;
    }
    const { error: erroRemover } = await armazenamento.remove(data.map((f) => `${pasta}/${f.name}`));
    if (erroRemover) {
      console.error(`Falha ao apagar fotos de ${bucket}/${pasta}:`, erroRemover.message);
      return;
    }
  }
}

import { Suspense } from "react";
import Link from "next/link";
import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { sincronizarConquistas } from "@/lib/conquistas";
import { formatarDia, dataLocalSP } from "@/lib/datas";
import { exigirAcesso } from "@/lib/grupo";
import { plural } from "@/lib/plural";
import { carregarHistorico } from "@/lib/regras-servidor";
import { MEDALHAS } from "@/lib/regras/medalhas";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { apagarRecompensa, cumprirRecompensa } from "./acoes";
import { NovaRecompensa } from "./nova";

const secao = "flex flex-col gap-4 rounded-xl border border-neutral-800 p-5";

async function Conteudo() {
  const { usuario } = await exigirAcesso("/recompensas");
  await sincronizarConquistas();
  const supabase = await criarClienteServidor();
  const [h, medalhas, recompensas] = await Promise.all([
    carregarHistorico(),
    supabase.from("medalhas").select("codigo, liberada_em").eq("user_id", usuario.id),
    supabase
      .from("recompensas")
      .select("id, descricao, semanas, liberada_em, cumprida_em")
      .eq("user_id", usuario.id)
      .order("semanas")
      .order("criado_em"),
  ]);
  if (medalhas.error) throw new Error(`Falha ao buscar medalhas: ${medalhas.error.message}`);
  if (recompensas.error) throw new Error(`Falha ao buscar recompensas: ${recompensas.error.message}`);
  const ofensiva = h?.individual.ofensiva ?? 0;
  const ganhas = new Map(medalhas.data.map((m) => [m.codigo, m.liberada_em]));
  const dia = (iso: string) => formatarDia(dataLocalSP(new Date(iso)));

  return (
    <>
      <section className={secao}>
        <h2 className="text-xl font-semibold">Medalhas</h2>
        <ul className="grid grid-cols-2 gap-3">
          {MEDALHAS.map((m) => {
            const quando = ganhas.get(m.codigo);
            return (
              <li
                key={m.codigo}
                className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-center ${
                  quando ? "border-neutral-600" : "border-neutral-900 opacity-50"
                }`}
              >
                <span aria-hidden="true" className={`text-3xl ${quando ? "" : "grayscale"}`}>
                  {m.icone}
                </span>
                <span className="text-sm font-medium">{m.titulo}</span>
                <span className="text-xs text-neutral-400">{quando ? `Ganhou em ${dia(quando)}` : "Ainda não"}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={secao}>
        <h2 className="text-xl font-semibold">Minhas recompensas</h2>
        <p className="text-sm text-neutral-400">
          Combine um prêmio com você mesmo. Só você vê esta lista. Sua ofensiva agora:{" "}
          {plural(ofensiva, "semana", "semanas")}.
        </p>
        {recompensas.data.length > 0 && (
          <ul className="flex flex-col gap-4">
            {recompensas.data.map((r) => (
              <li key={r.id} className="flex flex-col gap-2 rounded-lg border border-neutral-800 p-3">
                <span className="font-medium">
                  {r.liberada_em && !r.cumprida_em && <span aria-hidden="true">🎁 </span>}
                  {r.descricao}
                </span>
                <span className="text-sm text-neutral-400">
                  {r.cumprida_em
                    ? `Cumprida em ${dia(r.cumprida_em)} ✓`
                    : r.liberada_em
                      ? `Liberada em ${dia(r.liberada_em)}! Ofensiva de ${plural(r.semanas, "semana", "semanas")}.`
                      : `Ofensiva de ${plural(r.semanas, "semana", "semanas")}: faltam ${plural(
                          Math.max(r.semanas - ofensiva, 1),
                          "semana",
                          "semanas",
                        )}.`}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {r.liberada_em && !r.cumprida_em && (
                    <ConfirmarAcao
                      rotulo="Marcar como cumprida"
                      pergunta={`Já se deu "${r.descricao}"?`}
                      rotuloConfirmar="Cumprida"
                      acao={cumprirRecompensa}
                      campos={{ id: r.id }}
                    />
                  )}
                  <ConfirmarAcao
                    rotulo="Apagar"
                    pergunta={`Apagar "${r.descricao}"?`}
                    rotuloConfirmar="Apagar"
                    acao={apagarRecompensa}
                    campos={{ id: r.id }}
                    perigo
                    className="rounded-lg border border-red-900 px-3 py-2 text-sm text-red-400"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        <NovaRecompensa />
      </section>
    </>
  );
}

export default function PaginaRecompensas() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <h1 className="text-3xl font-semibold">Medalhas e recompensas</h1>
      <Suspense fallback={<p className="text-neutral-400">Carregando...</p>}>
        <Conteudo />
      </Suspense>
      <Link href="/" className="text-sm text-neutral-300 underline">
        Voltar
      </Link>
    </main>
  );
}

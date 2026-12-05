import { Suspense } from "react";
import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { Icone } from "@/components/Icone";
import { Cabecalho, Carregando, Tela } from "@/components/Tela";
import { sincronizarConquistas } from "@/lib/conquistas";
import { formatarDia, dataLocalSP } from "@/lib/datas";
import { exigirAcesso } from "@/lib/grupo";
import { plural } from "@/lib/plural";
import { carregarHistorico } from "@/lib/regras-servidor";
import { MEDALHAS } from "@/lib/regras/medalhas";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { apagarRecompensa, cumprirRecompensa } from "./acoes";
import { NovaRecompensa } from "./nova";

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
      <section className="cartao flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-titulo text-xl font-extrabold">Medalhas</h2>
          <p className="text-sm font-semibold text-apoio">Saem sozinhas conforme sua ofensiva cresce.</p>
        </div>
        <ul className="grid grid-cols-2 gap-2.5">
          {MEDALHAS.map((m) => {
            const quando = ganhas.get(m.codigo);
            return (
              <li
                key={m.codigo}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-center ${
                  quando ? "border-amarelo/50 bg-amarelo/5" : "border-borda opacity-60"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`grid h-12 w-12 place-items-center rounded-full text-2xl ${
                    quando ? "bg-amarelo/20" : "bg-superficie-2 grayscale"
                  }`}
                >
                  {m.icone}
                </span>
                <span className="text-sm font-extrabold">{m.titulo}</span>
                <span className="text-xs font-semibold text-apoio">
                  {quando ? `Ganhou em ${dia(quando)}` : "Ainda não"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="cartao flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="font-titulo text-xl font-extrabold">Minhas recompensas</h2>
          <p className="text-sm font-semibold text-apoio">
            Combine um prêmio com você mesmo: ele libera quando sua ofensiva chegar lá. Só você vê esta lista.
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold">
            <Icone nome="chama" className="h-4 w-4 text-brasa" />
            Sua ofensiva agora: {plural(ofensiva, "semana", "semanas")}
          </p>
        </div>
        {recompensas.data.length > 0 && (
          <ul className="flex flex-col gap-3">
            {recompensas.data.map((r) => {
              const liberada = !!r.liberada_em && !r.cumprida_em;
              const progresso = r.liberada_em ? 1 : Math.min(1, ofensiva / r.semanas);
              return (
                <li
                  key={r.id}
                  className={`flex flex-col gap-2.5 rounded-2xl border-2 p-3.5 ${
                    liberada ? "border-amarelo/60 bg-amarelo/5" : "border-borda"
                  }`}
                >
                  <span className="flex items-center gap-2 font-extrabold">
                    <Icone
                      nome={r.cumprida_em ? "check" : "presente"}
                      className={`h-5 w-5 shrink-0 ${
                        r.cumprida_em ? "text-verde" : liberada ? "text-amarelo" : "text-apoio"
                      }`}
                    />
                    {r.descricao}
                  </span>
                  {!r.cumprida_em && (
                    <div className="h-2 overflow-hidden rounded-full bg-superficie-2" aria-hidden="true">
                      <div
                        className={`h-full rounded-full ${liberada ? "bg-amarelo" : "bg-brasa"}`}
                        style={{ width: `${Math.max(progresso * 100, 4)}%` }}
                      />
                    </div>
                  )}
                  <span className="text-sm font-semibold text-apoio">
                    {r.cumprida_em
                      ? `Cumprida em ${dia(r.cumprida_em)}`
                      : r.liberada_em
                        ? `Liberada em ${dia(r.liberada_em)}! Pode se dar esse prêmio.`
                        : `Ofensiva de ${plural(r.semanas, "semana", "semanas")}: faltam ${plural(
                            Math.max(r.semanas - ofensiva, 1),
                            "semana",
                            "semanas",
                          )}.`}
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {liberada && (
                      <ConfirmarAcao
                        rotulo="Já me dei"
                        pergunta={`Já se deu "${r.descricao}"?`}
                        rotuloConfirmar="Cumprida"
                        acao={cumprirRecompensa}
                        campos={{ id: r.id }}
                        icone="check"
                      />
                    )}
                    <ConfirmarAcao
                      rotulo="Apagar"
                      pergunta={`Apagar "${r.descricao}"?`}
                      rotuloConfirmar="Apagar"
                      acao={apagarRecompensa}
                      campos={{ id: r.id }}
                      perigo
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <NovaRecompensa />
      </section>
    </>
  );
}

export default function PaginaRecompensas() {
  return (
    <Tela abas>
      <Cabecalho titulo="Medalhas e prêmios" />
      <Suspense fallback={<Carregando />}>
        <Conteudo />
      </Suspense>
    </Tela>
  );
}

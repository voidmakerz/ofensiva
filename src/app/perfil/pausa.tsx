import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { Icone } from "@/components/Icone";
import { dataLocalSP, formatarDia } from "@/lib/datas";
import { resumoPausas } from "@/lib/regras/pausa";
import { domingoDa } from "@/lib/regras/semana";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { cancelarPausa, pausarSemana } from "./acoes";

// Seção 4.5: sem motivo e sem aprovação. A semana pausada não soma, não zera e não gasta escudo.
export async function SecaoPausa({ userId, className }: { userId: string; className: string }) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("pausas")
    .select("semana")
    .eq("user_id", userId)
    .is("cancelada_em", null);
  if (error) throw new Error(`Falha ao buscar pausas: ${error.message}`);
  const resumo = resumoPausas(
    (data ?? []).map((p) => p.semana),
    dataLocalSP(new Date()),
  );
  const periodo = (segunda: string) => `${formatarDia(segunda)} a ${formatarDia(domingoDa(segunda))}`;

  return (
    <section className={className}>
      <h2 className="flex items-center gap-2 font-titulo text-xl font-extrabold">
        <Icone nome="pausa" className="h-5 w-5 text-azul" />
        Pausar a semana
      </h2>
      <p className="text-sm font-semibold text-apoio">
        Viagem, doença ou semana puxada? A semana pausada não soma, não zera a ofensiva e não gasta escudo.
      </p>
      <ul className="flex flex-col gap-4">
        {resumo.semanas.map((s) => (
          <li
            key={s.segunda}
            className={`flex flex-col gap-2 rounded-2xl border-2 p-3 ${s.pausada ? "border-azul/50 bg-azul/5" : "border-borda"}`}
          >
            <span className="flex flex-wrap items-center gap-x-2">
              <span className="font-extrabold">{s.rotulo}</span>
              <span className="text-sm font-semibold text-apoio">{periodo(s.segunda)}</span>
              {s.pausada && (
                <span className="rounded-full bg-azul/15 px-2.5 py-0.5 text-xs font-extrabold text-azul">Pausada</span>
              )}
            </span>
            {s.pausada ? (
              <ConfirmarAcao
                rotulo="Cancelar pausa"
                pergunta={`Cancelar a pausa de ${periodo(s.segunda)}? A semana volta a contar.`}
                rotuloConfirmar="Cancelar pausa"
                acao={cancelarPausa}
                campos={{ semana: s.segunda }}
                icone="seta"
              />
            ) : s.podePausar ? (
              <ConfirmarAcao
                rotulo="Pausar"
                pergunta={`Pausar ${periodo(s.segunda)}? Conta como 1 das ${resumo.limite} pausas do ano.`}
                rotuloConfirmar="Pausar"
                acao={pausarSemana}
                campos={{ semana: s.segunda }}
                icone="pausa"
              />
            ) : (
              <span className="text-sm font-semibold text-apoio">Você já usou as {resumo.limite} pausas deste ano.</span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-sm font-extrabold">
        Pausas em {resumo.ano}: {resumo.usadas} de {resumo.limite}
      </p>
      {resumo.doAno.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm font-semibold text-apoio">
          {resumo.doAno.map((p) => (
            <li key={p}>{periodo(p)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

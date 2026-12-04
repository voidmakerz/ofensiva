import { ConfirmarAcao } from "@/components/ConfirmarAcao";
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
      <h2 className="text-xl font-semibold">Pausar a semana</h2>
      <p className="text-sm text-neutral-400">
        Viagem, doença ou semana puxada? A semana pausada não soma, não zera a ofensiva e não gasta escudo.
      </p>
      <ul className="flex flex-col gap-4">
        {resumo.semanas.map((s) => (
          <li key={s.segunda} className="flex flex-col gap-2">
            <span>
              <span className="font-medium">{s.rotulo}</span>{" "}
              <span className="text-sm text-neutral-400">({periodo(s.segunda)})</span>
              {s.pausada && <span className="ml-2 rounded-full bg-neutral-800 px-2 py-0.5 text-xs">Pausada</span>}
            </span>
            {s.pausada ? (
              <ConfirmarAcao
                rotulo="Cancelar pausa"
                pergunta={`Cancelar a pausa de ${periodo(s.segunda)}? A semana volta a contar.`}
                rotuloConfirmar="Cancelar pausa"
                acao={cancelarPausa}
                campos={{ semana: s.segunda }}
              />
            ) : s.podePausar ? (
              <ConfirmarAcao
                rotulo="Pausar"
                pergunta={`Pausar ${periodo(s.segunda)}? Conta como 1 das ${resumo.limite} pausas do ano.`}
                rotuloConfirmar="Pausar"
                acao={pausarSemana}
                campos={{ semana: s.segunda }}
              />
            ) : (
              <span className="text-sm text-neutral-400">Você já usou as {resumo.limite} pausas deste ano.</span>
            )}
          </li>
        ))}
      </ul>
      <p className="text-sm text-neutral-300">
        Pausas em {resumo.ano}: {resumo.usadas} de {resumo.limite}
      </p>
      {resumo.doAno.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-neutral-400">
          {resumo.doAno.map((p) => (
            <li key={p}>{periodo(p)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

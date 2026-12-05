"use client";

import { useState } from "react";
import { Icone, type NomeIcone } from "@/components/Icone";
import { plural } from "@/lib/plural";
import type { ProgressoGrupo } from "@/lib/regras/grupo";
import { MAX_ESCUDOS, SEMANAS_POR_ESCUDO } from "@/lib/regras/ofensiva";

type Chave = "ofensiva" | "escudos" | "grupo";

type Props = {
  ofensiva: number;
  escudos: number;
  contadorEscudo: number;
  ofensivaGrupo: number;
  grupoAtual: ProgressoGrupo | null;
  provisoria: boolean;
};

const CORES: Record<Chave, { texto: string; borda: string; dica: string }> = {
  ofensiva: { texto: "text-brasa", borda: "border-brasa/50", dica: "border-brasa/40 bg-brasa/10 text-[#ffd9c7]" },
  escudos: { texto: "text-azul", borda: "border-azul/50", dica: "border-azul/40 bg-azul/10 text-[#d6e8ff]" },
  grupo: { texto: "text-verde", borda: "border-verde/50", dica: "border-verde/40 bg-verde/10 text-[#d3f7e1]" },
};

// Os três números da ofensiva, cada um com um "?" que explica a regra em uma frase.
export function Placar({ ofensiva, escudos, contadorEscudo, ofensivaGrupo, grupoAtual, provisoria }: Props) {
  const [aberta, setAberta] = useState<Chave | null>(null);

  const itens: { chave: Chave; titulo: string; icone: NomeIcone; valor: number; legenda: string; explicacao: string }[] = [
    {
      chave: "ofensiva",
      titulo: "Ofensiva",
      icone: "chama",
      valor: ofensiva,
      legenda: ofensiva === 1 ? "semana" : "semanas",
      explicacao:
        "Semanas seguidas em que você bateu a meta da sua rotina. Bateu a meta até domingo, ela sobe 1.",
    },
    {
      chave: "escudos",
      titulo: "Escudos",
      icone: "escudo",
      valor: escudos,
      legenda: escudos >= MAX_ESCUDOS ? "no máximo" : `${contadorEscudo} de ${SEMANAS_POR_ESCUDO} p/ o próximo`,
      explicacao: `A cada ${SEMANAS_POR_ESCUDO} semanas com a meta batida, você ganha 1 escudo (guarda até ${MAX_ESCUDOS}). Se uma semana não fechar, ele é gasto e sua ofensiva não zera.`,
    },
    {
      chave: "grupo",
      titulo: "Grupo",
      icone: "grupo",
      valor: ofensivaGrupo,
      legenda: ofensivaGrupo === 1 ? "semana" : "semanas",
      explicacao: grupoAtual
        ? `Semanas seguidas em que gente suficiente do grupo bateu a meta. Esta semana: ${grupoAtual.cumpriram} de ${plural(grupoAtual.participantes, "pessoa", "pessoas")} já bateu; o grupo precisa de ${grupoAtual.necessarios}.`
        : "Semanas seguidas em que gente suficiente do grupo bateu a meta. Quanto mais gente treinando, mais forte o grupo.",
    },
  ];
  const dica = itens.find((i) => i.chave === aberta);

  return (
    <section aria-label="Sua ofensiva" className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2.5">
        {itens.map((i) => (
          <div
            key={i.chave}
            className={`relative flex flex-col rounded-[18px] border bg-superficie px-2.5 py-3 ${
              aberta === i.chave ? CORES[i.chave].borda : "border-borda"
            }`}
          >
            <button
              type="button"
              aria-expanded={aberta === i.chave}
              aria-controls="explicacao-placar"
              aria-label={`O que é ${i.titulo.toLowerCase()}?`}
              onClick={() => setAberta(aberta === i.chave ? null : i.chave)}
              className={`absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full border text-xs font-extrabold ${
                aberta === i.chave ? `${CORES[i.chave].borda} ${CORES[i.chave].texto}` : "border-borda text-apoio"
              }`}
            >
              ?
            </button>
            <span className="text-xs font-bold text-apoio">{i.titulo}</span>
            <span className="mt-1 flex items-center gap-1 font-titulo text-[28px] leading-none font-extrabold">
              <Icone nome={i.icone} className={`h-6 w-6 ${CORES[i.chave].texto}`} />
              {i.valor}
            </span>
            <span className="mt-1 text-[11px] leading-tight font-bold text-apoio">{i.legenda}</span>
          </div>
        ))}
      </div>
      <div id="explicacao-placar" aria-live="polite">
        {dica && (
          <p className={`rounded-2xl border px-3.5 py-2.5 text-sm leading-snug font-semibold ${CORES[dica.chave].dica}`}>
            <strong>{dica.titulo}:</strong> {dica.explicacao}
          </p>
        )}
      </div>
      {provisoria && (
        <p className="text-xs font-semibold text-apoio">O resultado da semana passada fica provisório até terça-feira.</p>
      )}
    </section>
  );
}

"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Icone, ICONE_MODALIDADE } from "@/components/Icone";
import { MAX_COMENTARIO } from "@/lib/checkin";
import { MODALIDADES } from "@/lib/modalidades";
import { apagarCheckin, editarCheckin } from "./acoes";

type Props = {
  checkinId: string;
  modalidade: string;
  comentario: string | null;
  minimo: boolean;
};

type Modo = "fechado" | "editar" | "apagar";

// Editar ou apagar o próprio check-in, na própria tela (sem window.confirm), como o "Contestar".
export function MeuCheckin({ checkinId, modalidade, comentario, minimo }: Props) {
  const [modo, setModo] = useState<Modo>("fechado");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, startTransition] = useTransition();
  const [novaModalidade, setNovaModalidade] = useState(modalidade);
  const [novoComentario, setNovoComentario] = useState(comentario ?? "");
  const [novoMinimo, setNovoMinimo] = useState(minimo);
  const id = useId();
  const botaoEditar = useRef<HTMLButtonElement>(null);
  const botaoApagar = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const origem = useRef<Modo>("fechado");

  // Ao abrir, o foco vai para o painel; ao fechar, volta para o botão que o abriu.
  useEffect(() => {
    if (modo !== "fechado") {
      origem.current = modo;
      painel.current?.querySelector<HTMLElement>("[data-foco-inicial]")?.focus();
    } else if (origem.current === "editar") {
      botaoEditar.current?.focus();
    } else if (origem.current === "apagar") {
      botaoApagar.current?.focus();
    }
  }, [modo]);

  function abrirEdicao() {
    setNovaModalidade(modalidade);
    setNovoComentario(comentario ?? "");
    setNovoMinimo(minimo);
    setErro(null);
    setModo("editar");
  }

  function fechar() {
    setErro(null);
    setModo("fechado");
  }

  function salvar() {
    setErro(null);
    startTransition(async () => {
      const r = await editarCheckin(checkinId, {
        modalidade: novaModalidade,
        comentario: novoComentario,
        minimo: novoMinimo,
      });
      if (r.erro) setErro(r.erro);
      else setModo("fechado");
    });
  }

  function apagar() {
    setErro(null);
    startTransition(async () => {
      const r = await apagarCheckin(checkinId);
      // Deu certo: o feed é renderizado de novo e este cartão some.
      if (r.erro) setErro(r.erro);
    });
  }

  if (modo === "fechado") {
    return (
      <div className="flex gap-4">
        <button
          ref={botaoEditar}
          type="button"
          onClick={abrirEdicao}
          className="-my-2 flex min-h-11 items-center gap-1 text-xs font-bold text-apoio underline underline-offset-4"
        >
          <Icone nome="lapis" className="h-3.5 w-3.5" />
          Editar
        </button>
        <button
          ref={botaoApagar}
          type="button"
          onClick={() => {
            setErro(null);
            setModo("apagar");
          }}
          className="-my-2 flex min-h-11 items-center gap-1 text-xs font-bold text-apoio underline underline-offset-4"
        >
          <Icone nome="lixeira" className="h-3.5 w-3.5" />
          Apagar
        </button>
      </div>
    );
  }

  if (modo === "apagar") {
    return (
      <div
        ref={painel}
        role="group"
        aria-labelledby={`${id}-pergunta`}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !pendente) fechar();
        }}
        className="flex flex-col gap-3 rounded-2xl border-2 border-perigo/40 bg-superficie-2 p-3.5 text-sm"
      >
        <p id={`${id}-pergunta`} className="font-semibold">
          Apagar este check-in? Ele sai do feed com a foto, e sua ofensiva, seus pontos e o ranking são
          recalculados. Se alguém já tiver contestado, você não poderá fazer outro nesse dia.
        </p>
        {erro && (
          <p role="alert" className="mensagem-erro">
            {erro}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={apagar}
            disabled={pendente}
            className="flex-1 rounded-xl bg-perigo px-3 py-2.5 font-extrabold text-[#2a0b08] disabled:opacity-50"
          >
            {pendente ? "Apagando..." : "Sim, apagar"}
          </button>
          <button
            type="button"
            data-foco-inicial
            onClick={fechar}
            disabled={pendente}
            className="flex-1 rounded-xl border-2 border-borda px-3 py-2.5 font-extrabold"
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={painel}
      role="group"
      aria-labelledby={`${id}-titulo`}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !pendente) fechar();
      }}
      className="flex flex-col gap-4 rounded-2xl border-2 border-borda bg-superficie-2 p-3.5"
    >
      <p id={`${id}-titulo`} className="font-extrabold">
        Editar check-in
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-2">O que você treinou?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODALIDADES.map((m, i) => (
            <button
              key={m.valor}
              type="button"
              data-foco-inicial={i === 0 ? true : undefined}
              aria-pressed={novaModalidade === m.valor}
              onClick={() => setNovaModalidade(m.valor)}
              className="opcao text-sm"
            >
              <Icone nome={ICONE_MODALIDADE[m.valor]} className="h-6 w-6" />
              {m.rotulo}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-comentario`} className="rotulo">
          Comentário <span className="font-semibold text-apoio">(opcional)</span>
        </label>
        <textarea
          id={`${id}-comentario`}
          rows={3}
          maxLength={MAX_COMENTARIO}
          value={novoComentario}
          onChange={(e) => setNovoComentario(e.target.value)}
          className="campo text-base"
        />
        <span className="self-end text-xs font-semibold text-apoio">
          {novoComentario.length}/{MAX_COMENTARIO}
        </span>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-borda bg-superficie px-4 py-3">
        <span className="flex flex-1 flex-col">
          <span className="font-extrabold">Treino mínimo</span>
          <span className="text-sm font-semibold text-apoio">Dia corrido? Um treino curto vale igual.</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={novoMinimo}
          onChange={(e) => setNovoMinimo(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-[30px] w-[52px] shrink-0 rounded-full border-2 border-borda-controle bg-superficie-2 transition peer-checked:border-brasa peer-checked:bg-brasa peer-focus-visible:outline-3 peer-focus-visible:outline-brasa after:absolute after:top-[3px] after:left-[3px] after:h-5 after:w-5 after:rounded-full after:bg-apoio after:transition peer-checked:after:translate-x-[22px] peer-checked:after:bg-tinta"
        />
      </label>

      <p className="text-xs font-semibold text-apoio">A foto não muda. Para trocar, apague e faça de novo.</p>

      {erro && (
        <p role="alert" className="mensagem-erro">
          {erro}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={salvar}
          disabled={pendente}
          className="flex-1 rounded-xl bg-brasa px-3 py-2.5 text-sm font-extrabold text-tinta disabled:opacity-50"
        >
          {pendente ? "Salvando..." : "Salvar"}
        </button>
        <button
          type="button"
          onClick={fechar}
          disabled={pendente}
          className="flex-1 rounded-xl border-2 border-borda px-3 py-2.5 text-sm font-extrabold"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

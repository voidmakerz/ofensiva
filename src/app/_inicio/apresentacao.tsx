"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Jab } from "@/components/Jab";
import type { Humor } from "@/lib/mascote";

// Primeira vez na tela inicial: o Jab explica as regras em 3 passos.
// Fica guardado só neste aparelho (localStorage): não precisa de banco.
const CHAVE = "ofensiva:apresentacao-vista";

const PASSOS: { humor: Humor; titulo: string; texto: string }[] = [
  {
    humor: "guarda",
    titulo: "E aí! Eu sou o Jab",
    texto:
      "Um tatu-bola boxeador e seu parceiro de treino. Vou te avisar o que fazer a cada dia. Bora manter a ofensiva juntos?",
  },
  {
    humor: "comemorando",
    titulo: "Treinou? Faz check-in",
    texto:
      "Tire uma foto do treino e faça o check-in. Bateu a meta da sua rotina até domingo, sua ofensiva sobe 1 semana.",
  },
  {
    humor: "escudo",
    titulo: "Meu casco é seu escudo",
    texto:
      "A cada 4 semanas com a meta batida, você ganha um escudo. Se uma semana der ruim, ele segura sua ofensiva.",
  },
];

const semAssinatura = () => () => {};

function jaViu(): boolean {
  try {
    return window.localStorage.getItem(CHAVE) === "1";
  } catch {
    return true; // sem acesso ao armazenamento: não insiste a cada visita
  }
}

export function Apresentacao({ nome }: { nome: string }) {
  // No servidor e na hidratação vale "já viu" (mesmo HTML dos dois lados); depois o navegador decide.
  const vista = useSyncExternalStore(semAssinatura, jaViu, () => true);
  const [fechada, setFechada] = useState(false);
  const [passo, setPasso] = useState(0);
  const caixa = useRef<HTMLDialogElement>(null);
  const aberta = !vista && !fechada;

  // showModal() deixa o resto da página inerte e prende o foco no diálogo (Tab não escapa).
  useEffect(() => {
    const d = caixa.current;
    if (aberta && d && !d.open) d.showModal();
  }, [aberta]);

  if (!aberta) return null;

  function fechar() {
    try {
      window.localStorage.setItem(CHAVE, "1");
    } catch {
      // segue sem guardar
    }
    setFechada(true);
  }

  const atual = PASSOS[passo];
  const ultimo = passo === PASSOS.length - 1;
  const primeiroNome = nome.trim().split(/\s+/)[0];

  return (
    <dialog
      ref={caixa}
      aria-labelledby="apresentacao-titulo"
      onCancel={(e) => {
        // Escape: fecha guardando que já viu (sem isso o navegador só esconderia o diálogo).
        e.preventDefault();
        fechar();
      }}
      className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none flex-col border-0 bg-fundo p-0 text-texto"
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5" aria-hidden="true">
            {PASSOS.map((p, i) => (
              <span key={p.titulo} className={`h-2 w-7 rounded-full ${i === passo ? "bg-brasa" : "bg-superficie-2"}`} />
            ))}
          </div>
          <p role="status" className="sr-only">
            Passo {passo + 1} de {PASSOS.length}
          </p>
          <button type="button" onClick={fechar} className="botao-texto py-2">
            Pular
          </button>
        </div>

        <div className="flex justify-center">
          <Jab key={atual.humor} humor={atual.humor} tamanho={210} className="comemorar" />
        </div>

        <div className="flex flex-col gap-3 text-center">
          <h2 id="apresentacao-titulo" className="font-titulo text-[30px] leading-tight font-extrabold">
            {passo === 0 && primeiroNome ? `E aí, ${primeiroNome}! Eu sou o Jab` : atual.titulo}
          </h2>
          <p aria-live="polite" className="text-[17px] leading-relaxed font-semibold text-apoio">
            {atual.texto}
          </p>
        </div>

        <button
          type="button"
          autoFocus
          onClick={() => (ultimo ? fechar() : setPasso(passo + 1))}
          className="botao-principal"
        >
          {ultimo ? "Bora treinar!" : "Próximo"}
        </button>
      </div>
    </dialog>
  );
}

"use client";

import { useState, useSyncExternalStore } from "react";
import { Icone } from "@/components/Icone";
import { comoInstalar, type ComoInstalar } from "@/lib/instalar";
import { assinarInstalacao, esquecerPedido, pedidoDeInstalacao } from "@/lib/instalar-cliente";

// Aviso para instalar o app na tela de início. Some quando já está instalado ou quando a pessoa
// toca em "Agora não" (guardado só neste aparelho).
const CHAVE = "ofensiva:aviso-instalar-fechado";

function situacao(): ComoInstalar | "fechado" {
  try {
    if (window.localStorage.getItem(CHAVE) === "1") return "fechado";
  } catch {
    // segue sem lembrar
  }
  const instalado =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return comoInstalar({ ua: navigator.userAgent, toques: navigator.maxTouchPoints, instalado, temPrompt: pedidoDeInstalacao() !== null });
}

export function AvisoInstalar() {
  // No servidor e na hidratação: nada (o HTML dos dois lados é igual); depois o navegador decide.
  const atual = useSyncExternalStore(assinarInstalacao, situacao, () => "nada" as const);
  const [fechado, setFechado] = useState(false);
  const [instalando, setInstalando] = useState(false);

  if (fechado || atual === "nada" || atual === "fechado") return null;

  function fechar() {
    try {
      window.localStorage.setItem(CHAVE, "1");
    } catch {
      // só esconde nesta visita
    }
    setFechado(true);
  }

  async function instalar() {
    const pedido = pedidoDeInstalacao();
    if (!pedido) return;
    setInstalando(true);
    try {
      await pedido.prompt();
      const { outcome } = await pedido.userChoice;
      if (outcome === "accepted") setFechado(true);
      esquecerPedido(); // o mesmo pedido não pode ser usado duas vezes
    } finally {
      setInstalando(false);
    }
  }

  return (
    <section aria-labelledby="aviso-instalar" className="cartao flex flex-col gap-3">
      <h2 id="aviso-instalar" className="flex items-center gap-2 font-titulo text-xl font-extrabold">
        <Icone nome="celular" className="h-5 w-5 text-brasa" />
        Tenha o Ofensiva na tela de início
      </h2>
      {atual === "botao" && (
        <p className="text-sm font-semibold text-apoio">Abre como um app, em tela cheia, e dá para receber avisos do grupo.</p>
      )}
      {atual === "ios" && (
        <p className="text-sm font-semibold text-apoio">
          No Safari, toque em <strong className="text-texto">Compartilhar</strong> (o quadrado com a seta para cima) e
          depois em <strong className="text-texto">Adicionar à Tela de Início</strong>.
        </p>
      )}
      {atual === "menu" && (
        <p className="text-sm font-semibold text-apoio">
          No menu do navegador (os três pontinhos), toque em <strong className="text-texto">Instalar app</strong> ou{" "}
          <strong className="text-texto">Adicionar à tela inicial</strong>.
        </p>
      )}
      <div className="flex gap-2">
        {atual === "botao" && (
          <button type="button" onClick={instalar} disabled={instalando} className="botao-principal flex-1 py-2.5 text-sm">
            {instalando ? "Abrindo..." : "Instalar o app"}
          </button>
        )}
        <button type="button" onClick={fechar} className="botao-secundario flex-1 py-2.5 text-sm">
          Agora não
        </button>
      </div>
    </section>
  );
}

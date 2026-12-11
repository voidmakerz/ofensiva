"use client";

// Guarda o pedido de instalação do navegador (Chrome, Edge, Samsung). O evento chega uma vez, logo
// no início, em qualquer página: por isso a escuta fica no layout raiz (OuvinteInstalar).
export type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let pedido: EventoInstalar | null = null;
const ouvintes = new Set<() => void>();
let escutando = false;

function avisar() {
  ouvintes.forEach((f) => f());
}

export function escutarInstalacao() {
  if (escutando || typeof window === "undefined") return;
  escutando = true;
  window.addEventListener("beforeinstallprompt", (e) => {
    // Sem preventDefault o Chrome mostraria a própria barrinha; o botão é o do aviso.
    e.preventDefault();
    pedido = e as EventoInstalar;
    avisar();
  });
  window.addEventListener("appinstalled", () => {
    pedido = null;
    avisar();
  });
}

export function pedidoDeInstalacao(): EventoInstalar | null {
  return pedido;
}

export function esquecerPedido() {
  pedido = null;
  avisar();
}

export function assinarInstalacao(f: () => void) {
  ouvintes.add(f);
  return () => {
    ouvintes.delete(f);
  };
}

escutarInstalacao();

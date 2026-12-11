"use client";

import { useEffect, useRef, useState } from "react";
import { Icone } from "./Icone";

// Foto do check-in que abre em tela cheia ao tocar. <dialog> com showModal(): o resto da página
// fica inerte, o foco fica preso no diálogo e o Escape fecha.
export function FotoAmpliavel({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [aberta, setAberta] = useState(false);
  const caixa = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = caixa.current;
    if (!d) return;
    if (aberta && !d.open) d.showModal();
    if (!aberta && d.open) d.close();
  }, [aberta]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAberta(true)}
        aria-label={`${alt} (abrir em tela cheia)`}
        className="block w-full cursor-zoom-in rounded-2xl"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" loading="lazy" className={className} />
      </button>
      <dialog
        ref={caixa}
        aria-label={alt}
        onClose={() => setAberta(false)}
        onClick={(e) => {
          // Toque fora da foto (no fundo) fecha.
          if (e.target === e.currentTarget) setAberta(false);
        }}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-black/95 p-0 text-texto"
      >
        {aberta && (
          <div
            className="flex h-full w-full items-center justify-center p-3"
            onClick={(e) => {
              if (e.target === e.currentTarget) setAberta(false);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={alt} className="max-h-full max-w-full rounded-xl object-contain" />
          </div>
        )}
        <button
          type="button"
          onClick={() => setAberta(false)}
          aria-label="Fechar foto"
          className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 grid h-11 w-11 place-items-center rounded-full border border-borda bg-superficie text-texto"
        >
          <Icone nome="fechar" className="h-5 w-5" />
        </button>
      </dialog>
    </>
  );
}

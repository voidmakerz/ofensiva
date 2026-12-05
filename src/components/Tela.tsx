import Link from "next/link";
import { BarraAbas } from "./BarraAbas";
import { Icone } from "./Icone";

// Moldura de toda tela: largura de celular, respiro nas bordas e, nas telas principais,
// a barra de abas fixa embaixo (com espaço para ela não cobrir o conteúdo).
export function Tela({
  children,
  abas = false,
  centralizada = false,
}: {
  children: React.ReactNode;
  abas?: boolean;
  centralizada?: boolean;
}) {
  return (
    <>
      <main
        className={`mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 pt-6 ${abas ? "pb-28" : "pb-8"} ${
          centralizada ? "justify-center" : ""
        }`}
      >
        {children}
      </main>
      {abas && <BarraAbas />}
    </>
  );
}

// Título da tela, com botão de voltar quando ela não é uma aba.
export function Cabecalho({
  titulo,
  voltar,
  subtitulo,
}: {
  titulo: string;
  voltar?: string;
  subtitulo?: string;
}) {
  return (
    <header className="flex items-center gap-3">
      {voltar && (
        <Link
          href={voltar}
          aria-label="Voltar"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-borda bg-superficie text-texto"
        >
          <Icone nome="voltar" className="h-5 w-5" />
        </Link>
      )}
      <div className="flex flex-col">
        {subtitulo && <span className="text-[13px] font-bold text-apoio">{subtitulo}</span>}
        <h1 className="titulo-pagina">{titulo}</h1>
      </div>
    </header>
  );
}

export function Carregando() {
  return (
    <p role="status" className="font-bold text-apoio motion-safe:animate-pulse">
      Carregando...
    </p>
  );
}

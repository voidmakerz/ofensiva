"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone, type NomeIcone } from "./Icone";

const ABAS: { href: string; rotulo: string; icone: NomeIcone }[] = [
  { href: "/", rotulo: "Início", icone: "casa" },
  { href: "/feed", rotulo: "Feed", icone: "fotos" },
  { href: "/ranking", rotulo: "Ranking", icone: "trofeu" },
  { href: "/recompensas", rotulo: "Prêmios", icone: "presente" },
  { href: "/perfil", rotulo: "Perfil", icone: "usuario" },
];

// Navegação fixa embaixo: tudo a um toque, em qualquer tela principal.
export function BarraAbas() {
  const caminho = usePathname();
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-borda bg-superficie/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {ABAS.map((a) => {
          const ativa = a.href === "/" ? caminho === "/" : caminho.startsWith(a.href);
          return (
            <li key={a.href}>
              <Link
                href={a.href}
                aria-current={ativa ? "page" : undefined}
                className={`relative flex flex-col items-center gap-0.5 pt-2 pb-2.5 text-xs font-extrabold transition-colors ${
                  ativa
                    ? "text-brasa before:absolute before:top-0 before:h-[3px] before:w-8 before:rounded-full before:bg-brasa"
                    : "text-apoio hover:text-texto"
                }`}
              >
                <Icone nome={a.icone} className="h-[26px] w-[26px]" />
                {a.rotulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

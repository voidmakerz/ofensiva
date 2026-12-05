"use client";

import { useState, type FormEvent } from "react";
import { removerInscricaoPush } from "@/app/perfil/acoes";
import { Icone } from "@/components/Icone";
import { inscricaoExistente } from "@/lib/push-cliente";

// Antes de sair, desliga as notificações deste aparelho: num celular compartilhado,
// quem saiu não deve continuar recebendo avisos do grupo. Se falhar, sai assim mesmo.
async function desligarNotificacoes() {
  const inscricao = await inscricaoExistente();
  if (!inscricao) return;
  await removerInscricaoPush(inscricao.endpoint);
  await inscricao.unsubscribe();
}

export function SairDaConta() {
  const [saindo, setSaindo] = useState(false);

  async function sair(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const form = evento.currentTarget;
    setSaindo(true);
    try {
      await Promise.race([desligarNotificacoes(), new Promise((r) => setTimeout(r, 3000))]);
    } catch {
      // segue para o logout
    }
    form.submit();
  }

  return (
    <form action="/sair" method="POST" onSubmit={sair}>
      <button type="submit" disabled={saindo} className="botao-secundario text-apoio">
        <Icone nome="sair" className="h-5 w-5" />
        {saindo ? "Saindo..." : "Sair da conta"}
      </button>
    </form>
  );
}

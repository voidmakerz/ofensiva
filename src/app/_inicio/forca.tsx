import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import type { Forca, RespostaForca } from "@/lib/forca-servidor";
import { modalidadeValida, type Modalidade } from "@/lib/modalidades";
import { plural } from "@/lib/plural";
import { treinoMinimo } from "@/lib/regras/recomendacoes";
import { pedirForca } from "./acoes-forca";
import { ResponderForca } from "./responder";
import { CompartilharWhatsApp } from "./whatsapp";

function horasRestantes(expiraEm: string, agora: Date): number {
  return Math.max(1, Math.ceil((Date.parse(expiraEm) - agora.getTime()) / 3_600_000));
}

function Respostas({ respostas }: { respostas: RespostaForca[] }) {
  if (respostas.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1 text-sm">
      {respostas.map((r) => (
        <li key={r.id}>
          <span className="font-medium">{r.minha ? "Você" : r.nome}:</span> {r.texto}
        </li>
      ))}
    </ul>
  );
}

// Seção 4.9: os pedidos ativos dos colegas ficam no topo da tela inicial.
export function PedidosDosColegas({ forca }: { forca: Forca }) {
  if (forca.dosColegas.length === 0) return null;
  return (
    <section aria-label="Pedidos de força" className="flex flex-col gap-3">
      {forca.dosColegas.map((p) => (
        <article key={p.id} className="flex flex-col gap-3 rounded-xl border border-amber-800 bg-amber-950/40 p-4">
          <p className="font-medium">
            <span aria-hidden="true">🫂 </span>
            {p.nome} tá desanimado(a) e pediu força
          </p>
          <Respostas respostas={p.respostas} />
          {p.minhasRespostas < 3 ? (
            <ResponderForca pedidoId={p.id} nome={p.nome} />
          ) : (
            <p className="text-xs text-neutral-400">Você já mandou 3 mensagens. Valeu pela força!</p>
          )}
        </article>
      ))}
    </section>
  );
}

export function MeuPedidoDeForca({ forca, modalidade }: { forca: Forca; modalidade: string }) {
  const agora = new Date();
  const mod: Modalidade = modalidadeValida(modalidade) ? modalidade : "outra";
  if (!forca.meu) {
    return (
      <ConfirmarAcao
        rotulo="Tô desanimado"
        pergunta="Pedir força ao grupo? Seus colegas recebem uma notificação e podem te mandar uma mensagem."
        rotuloConfirmar="Pedir força"
        acao={pedirForca}
        className="w-full rounded-lg border border-neutral-700 px-4 py-3 text-neutral-200"
      />
    );
  }
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-neutral-700 p-4">
      <h2 className="font-semibold">Você pediu força</h2>
      <p className="text-sm text-neutral-400">
        Seu pedido fica no topo do grupo por mais {plural(horasRestantes(forca.meu.expiraEm, agora), "hora", "horas")}.
      </p>
      {forca.meu.respostas.length === 0 ? (
        <p className="text-sm text-neutral-300">Ainda sem respostas. Já já alguém aparece!</p>
      ) : (
        <Respostas respostas={forca.meu.respostas} />
      )}
      <p className="text-sm">
        <span className="font-medium">Que tal começar pequeno?</span> {treinoMinimo(mod)}
      </p>
      <CompartilharWhatsApp />
    </section>
  );
}

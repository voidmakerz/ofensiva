import { ConfirmarAcao } from "@/components/ConfirmarAcao";
import { Icone } from "@/components/Icone";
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

function Inicial({ nome }: { nome: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-amarelo bg-superficie-2 font-extrabold"
    >
      {nome.slice(0, 1).toUpperCase()}
    </span>
  );
}

function Respostas({ respostas }: { respostas: RespostaForca[] }) {
  if (respostas.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5">
      {respostas.map((r) => (
        <li key={r.id} className="rounded-2xl bg-superficie-2 px-3 py-2 text-sm font-semibold">
          <span className="font-extrabold text-amarelo">{r.minha ? "Você" : r.nome}:</span> {r.texto}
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
        <article key={p.id} className="flex flex-col gap-3 rounded-3xl border border-[#5a3220] bg-[#2a1a12] p-4">
          <div className="flex items-center gap-3">
            <Inicial nome={p.nome} />
            <p className="font-extrabold">
              {p.nome} pediu força
              <span className="block text-sm font-semibold text-apoio">Tá desanimado(a). Manda um incentivo!</span>
            </p>
          </div>
          <Respostas respostas={p.respostas} />
          {p.minhasRespostas < 3 ? (
            <ResponderForca pedidoId={p.id} nome={p.nome} />
          ) : (
            <p className="text-sm font-semibold text-apoio">Você já mandou 3 mensagens. Valeu pela força!</p>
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
      <div className="flex flex-col gap-1.5">
        <ConfirmarAcao
          rotulo="Tô desanimado"
          pergunta="Pedir força ao grupo? Seus colegas recebem uma notificação e podem te mandar uma mensagem."
          rotuloConfirmar="Pedir força"
          acao={pedirForca}
          className="botao-secundario"
          icone="coracao"
        />
        <p className="text-center text-xs font-semibold text-apoio">Bateu o desânimo? Peça força ao grupo.</p>
      </div>
    );
  }
  return (
    <section className="cartao flex flex-col gap-3">
      <h2 className="flex items-center gap-2 font-extrabold">
        <Icone nome="coracao" className="h-5 w-5 text-amarelo" />
        Você pediu força
      </h2>
      <p className="text-sm font-semibold text-apoio">
        Seu pedido fica no topo do grupo por mais {plural(horasRestantes(forca.meu.expiraEm, agora), "hora", "horas")}.
      </p>
      {forca.meu.respostas.length === 0 ? (
        <p className="text-sm font-semibold">Ainda sem respostas. Já já alguém aparece!</p>
      ) : (
        <Respostas respostas={forca.meu.respostas} />
      )}
      <p className="text-sm font-semibold">
        <span className="font-extrabold">Que tal começar pequeno?</span> {treinoMinimo(mod)}
      </p>
      <CompartilharWhatsApp />
    </section>
  );
}

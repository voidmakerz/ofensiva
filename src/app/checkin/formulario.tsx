"use client";

import { useActionState, useState } from "react";
import { unstable_rethrow } from "next/navigation";
import { criarClienteNavegador } from "@/lib/supabase/cliente";
import { mensagemErroFoto } from "@/lib/imagem/formato";
import { useFoto } from "@/lib/imagem/usar-foto";
import { MODALIDADES, type Modalidade } from "@/lib/modalidades";
import { caminhoFotoCheckin, MAX_COMENTARIO } from "@/lib/checkin";
import { registrarCheckin, type EstadoCheckin } from "./acoes";
import { Icone, ICONE_MODALIDADE } from "@/components/Icone";
import { dataLocalSP } from "@/lib/datas";
import type { PistasFoto } from "@/lib/imagem/pistas";
import { fotoDeOutroDia } from "@/lib/regras/validacao-foto";

// Mesma regra da coluna checkins.suspeito: avisa antes de enviar.
function fotoSuspeita(p: PistasFoto): boolean {
  return p.marcaIa || p.semDados || fotoDeOutroDia(p.fotoData, dataLocalSP(new Date()));
}

type Props = {
  groupId: string;
  userId: string;
  modalidadeInicial: Modalidade | null;
};

export function FormularioCheckin({ groupId, userId, modalidadeInicial }: Props) {
  // Campos controlados: o React 19 limpa campos não controlados quando a action termina.
  const [modalidade, setModalidade] = useState<Modalidade | null>(modalidadeInicial);
  const [comentario, setComentario] = useState("");
  const [minimo, setMinimo] = useState(false);
  // A foto é preparada ao ser escolhida e fica guardada mesmo se o envio falhar.
  const foto = useFoto("checkin");

  // Envia a foto já comprimida pelo navegador; o servidor só recebe o caminho.
  const [estado, enviar, enviando] = useActionState(
    async (anterior: EstadoCheckin, formData: FormData): Promise<EstadoCheckin> => {
      // Pega as pistas junto com a foto: se a pessoa trocar a foto no meio do envio, não mistura.
      const promessaPistas = foto.obterPistas();
      let comprimida: Blob | null;
      try {
        comprimida = await foto.obter();
      } catch (e) {
        return { erro: e instanceof Error ? e.message : mensagemErroFoto("formato") };
      }
      if (!comprimida) return { erro: "Escolha uma foto para o check-in." };

      const supabase = criarClienteNavegador();
      const caminho = caminhoFotoCheckin(groupId, userId, crypto.randomUUID());
      try {
        const { error } = await supabase.storage
          .from("checkins")
          .upload(caminho, comprimida, { contentType: "image/jpeg" });
        if (error) return { erro: mensagemErroFoto("envio") };
      } catch {
        return { erro: mensagemErroFoto("envio") };
      }
      formData.set("foto_path", caminho);
      const pistas = await promessaPistas;
      if (pistas) {
        formData.set("foto_origem", pistas.origem);
        if (pistas.fotoData) formData.set("foto_data", pistas.fotoData);
        if (pistas.semDados) formData.set("foto_sem_dados", "1");
        if (pistas.marcaIa) formData.set("foto_marca_ia", "1");
      }

      // Em caso de sucesso a action redireciona e não volta aqui.
      let resultado: EstadoCheckin;
      try {
        resultado = await registrarCheckin(anterior, formData);
      } catch (e) {
        // O redirect de sucesso é uma exceção interna do Next: deixa passar.
        unstable_rethrow(e);
        resultado = { erro: mensagemErroFoto("envio") };
      }
      if (resultado.erro) {
        // Foto enviada mas check-in recusado: apaga o arquivo órfão (melhor esforço).
        await supabase.storage
          .from("checkins")
          .remove([caminho])
          .catch(() => undefined);
      }
      return resultado;
    },
    { erro: null },
  );

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="modalidade" value={modalidade ?? ""} />

      <div className="flex flex-col gap-2">
        <span id="rotulo-foto" className="rotulo">
          Foto do treino
        </span>
        {/* Os campos de arquivo ficam escondidos: a área e os botões abrem a galeria ou a câmera. */}
        <label
          htmlFor="foto-galeria"
          className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border-2 border-dashed bg-superficie font-extrabold text-apoio transition focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brasa hover:border-apoio ${
            foto.previa ? "border-transparent" : "h-44 border-borda-controle"
          }`}
        >
          {foto.previa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={foto.previa} alt="Prévia da foto" className="max-h-72 w-full object-cover" />
          ) : foto.situacao === "preparando" ? (
            <span className="motion-safe:animate-pulse">Preparando a foto...</span>
          ) : (
            <>
              <Icone nome="camera" className="h-11 w-11 text-brasa" />
              Escolher foto
              <span className="text-xs font-semibold">obrigatória</span>
            </>
          )}
          <input
            id="foto-galeria"
            aria-label="Escolher foto do treino na galeria"
            type="file"
            accept="image/*"
            onChange={(e) => {
              foto.escolher(e.target.files?.[0], "galeria");
              e.target.value = ""; // permite escolher a mesma foto de novo
            }}
            className="sr-only"
          />
        </label>
        {/* Sempre montado: leitores de tela anunciam a mudança. */}
        <p role="status" className="sr-only">
          {foto.situacao === "preparando" ? "Preparando a foto" : foto.situacao === "pronta" ? "Foto pronta" : ""}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <label className="botao-secundario cursor-pointer py-2.5 text-sm focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brasa">
            <Icone nome="camera" className="h-5 w-5" />
            Tirar foto
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                foto.escolher(e.target.files?.[0], "camera");
                e.target.value = "";
              }}
              className="sr-only"
            />
          </label>
          <label
            htmlFor="foto-galeria"
            aria-hidden="true"
            className="botao-secundario cursor-pointer py-2.5 text-sm"
          >
            <Icone nome="fotos" className="h-5 w-5" />
            {foto.previa ? "Trocar foto" : "Galeria"}
          </label>
        </div>
        {/* Sempre montado: o aviso é anunciado quando aparece. */}
        <div role="status">
        {foto.pistas && fotoSuspeita(foto.pistas) && (
          <p className="rounded-2xl border border-amarelo/40 bg-amarelo/10 px-3.5 py-2.5 text-sm font-semibold text-amarelo">
            {foto.pistas.marcaIa
              ? "Essa imagem tem marca de feita por IA."
              : foto.pistas.semDados
                ? "Essa foto não tem os dados da câmera."
                : "Essa foto parece ser de outro dia."}{" "}
            Pode enviar: ela só passa a contar quando um colega do grupo tocar em “Vale!”.
          </p>
        )}
        </div>
        {foto.erro && (
          <p role="alert" className="mensagem-erro">
            {foto.erro}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-2">O que você treinou?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODALIDADES.map((m) => (
            <button
              key={m.valor}
              type="button"
              aria-pressed={modalidade === m.valor}
              onClick={() => setModalidade(m.valor)}
              className="opcao text-sm"
            >
              <Icone nome={ICONE_MODALIDADE[m.valor]} className="h-7 w-7" />
              {m.rotulo}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="comentario" className="rotulo">
          Quer contar algo? <span className="font-semibold text-apoio">(opcional)</span>
        </label>
        <textarea
          id="comentario"
          name="comentario"
          rows={3}
          maxLength={MAX_COMENTARIO}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          placeholder="Ex.: hoje bati meu recorde!"
          className="campo text-base"
        />
        <span className="self-end text-xs font-semibold text-apoio">
          {comentario.length}/{MAX_COMENTARIO}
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
          name="minimo"
          checked={minimo}
          onChange={(e) => setMinimo(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-[30px] w-[52px] shrink-0 rounded-full border-2 border-borda-controle bg-superficie-2 transition peer-checked:border-brasa peer-checked:bg-brasa peer-focus-visible:outline-3 peer-focus-visible:outline-brasa after:absolute after:top-[3px] after:left-[3px] after:h-5 after:w-5 after:rounded-full after:bg-apoio after:transition peer-checked:after:translate-x-[22px] peer-checked:after:bg-tinta"
        />
      </label>

      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      {(!modalidade || foto.situacao !== "pronta") && (
        <p className="text-sm font-semibold text-apoio">
          {foto.situacao === "preparando"
            ? "Aguarde a foto ficar pronta"
            : foto.situacao !== "pronta"
              ? "Escolha a foto do treino"
              : "Escolha o que você treinou"}{" "}
          para enviar.
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || !modalidade || foto.situacao !== "pronta"}
        className="botao-principal"
      >
        <Icone nome="check" />
        {enviando ? "Enviando..." : "Enviar check-in"}
      </button>
    </form>
  );
}

"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/cliente";
import { comprimirImagem } from "@/lib/imagem/comprimir";
import { MODALIDADES, type Modalidade } from "@/lib/modalidades";
import { caminhoFotoCheckin, MAX_COMENTARIO } from "@/lib/checkin";
import { registrarCheckin, type EstadoCheckin } from "./acoes";
import { Icone, ICONE_MODALIDADE } from "@/components/Icone";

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
  const [previa, setPrevia] = useState<string | null>(null);
  const urlLocal = useRef<string | null>(null);

  // Troca a prévia e libera a URL local (blob) anterior.
  function mostrarPrevia(arquivo: File | null) {
    if (urlLocal.current) URL.revokeObjectURL(urlLocal.current);
    urlLocal.current = arquivo ? URL.createObjectURL(arquivo) : null;
    setPrevia(urlLocal.current);
  }

  useEffect(
    () => () => {
      if (urlLocal.current) URL.revokeObjectURL(urlLocal.current);
    },
    [],
  );

  // Comprime e envia a foto no navegador; o servidor só recebe o caminho.
  const [estado, enviar, enviando] = useActionState(
    async (anterior: EstadoCheckin, formData: FormData): Promise<EstadoCheckin> => {
      const arquivo = formData.get("foto");
      formData.delete("foto");
      if (!(arquivo instanceof File) || arquivo.size === 0) {
        return { erro: "Escolha uma foto para o check-in." };
      }

      let comprimida: Blob;
      try {
        comprimida = await comprimirImagem(arquivo, "checkin");
      } catch {
        mostrarPrevia(null);
        return { erro: "Não foi possível usar essa foto. Tente outra." };
      }

      const supabase = criarClienteNavegador();
      const caminho = caminhoFotoCheckin(groupId, userId, crypto.randomUUID());
      const { error } = await supabase.storage
        .from("checkins")
        .upload(caminho, comprimida, { contentType: "image/jpeg" });
      if (error) {
        mostrarPrevia(null);
        return { erro: "Não foi possível enviar a foto. Tente outra." };
      }
      formData.set("foto_path", caminho);

      // Em caso de sucesso a action redireciona e não volta aqui.
      const resultado = await registrarCheckin(anterior, formData);
      if (resultado.erro) {
        // Foto enviada mas check-in recusado: apaga o arquivo órfão (melhor esforço).
        await supabase.storage
          .from("checkins")
          .remove([caminho])
          .catch(() => undefined);
        // O React limpa o campo de arquivo após o erro; a prévia acompanha.
        mostrarPrevia(null);
      }
      return resultado;
    },
    { erro: null },
  );

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="modalidade" value={modalidade ?? ""} />

      <div className="flex flex-col gap-2">
        <span id="rotulo-foto" className="rotulo">Foto do treino</span>
        {/* O campo de arquivo fica escondido: a área inteira abre a câmera ou a galeria. */}
        <label
          htmlFor="foto"
          className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-3xl border-2 border-dashed bg-superficie font-extrabold text-apoio transition focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brasa hover:border-apoio ${
            previa ? "border-transparent" : "h-44 border-borda-controle"
          }`}
        >
          {previa ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previa} alt="Prévia da foto" className="max-h-72 w-full object-cover" />
              <span className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-fundo/85 px-3 py-1.5 text-sm text-texto">
                <Icone nome="camera" className="h-4 w-4" />
                Trocar foto
              </span>
            </>
          ) : (
            <>
              <Icone nome="camera" className="h-11 w-11 text-brasa" />
              Tirar ou escolher foto
              <span className="text-xs font-semibold">obrigatória</span>
            </>
          )}
          <input
            id="foto"
            aria-describedby="rotulo-foto"
            name="foto"
            type="file"
            accept="image/*"
            required
            onChange={(e) => {
              mostrarPrevia(e.target.files?.[0] ?? null);
            }}
            className="sr-only"
          />
        </label>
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
      {!modalidade && <p className="text-sm font-semibold text-apoio">Escolha o que você treinou para enviar.</p>}
      <button type="submit" disabled={enviando || !modalidade} className="botao-principal">
        <Icone nome="check" />
        {enviando ? "Enviando..." : "Enviar check-in"}
      </button>
    </form>
  );
}

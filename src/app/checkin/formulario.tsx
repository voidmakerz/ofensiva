"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/cliente";
import { comprimirImagem } from "@/lib/imagem/comprimir";
import { MODALIDADES, type Modalidade } from "@/lib/modalidades";
import { caminhoFotoCheckin, MAX_COMENTARIO } from "@/lib/checkin";
import { registrarCheckin, type EstadoCheckin } from "./acoes";

const campo =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-lg outline-none focus:border-neutral-400";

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
        <label htmlFor="foto" className="text-sm text-neutral-300">
          Foto do treino
        </label>
        {previa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previa} alt="Prévia da foto" className="max-h-64 w-full rounded-lg object-cover" />
        )}
        <input
          id="foto"
          name="foto"
          type="file"
          accept="image/*"
          required
          onChange={(e) => {
            mostrarPrevia(e.target.files?.[0] ?? null);
          }}
          className="text-sm text-neutral-300 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-4 file:py-2 file:text-neutral-100"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm text-neutral-300">Modalidade</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODALIDADES.map((m) => (
            <button
              key={m.valor}
              type="button"
              aria-pressed={modalidade === m.valor}
              onClick={() => setModalidade(m.valor)}
              className={`rounded-lg border px-2 py-3 font-medium ${
                modalidade === m.valor
                  ? "border-neutral-100 bg-neutral-100 text-neutral-950"
                  : "border-neutral-700 bg-neutral-900 text-neutral-200"
              }`}
            >
              {m.rotulo}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="comentario" className="text-sm text-neutral-300">
          Comentário (opcional)
        </label>
        <textarea
          id="comentario"
          name="comentario"
          rows={3}
          maxLength={MAX_COMENTARIO}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          className={campo}
        />
        <span className="self-end text-xs text-neutral-400">
          {comentario.length}/{MAX_COMENTARIO}
        </span>
      </div>

      <label className="flex items-center gap-3 text-neutral-200">
        <input
          type="checkbox"
          name="minimo"
          checked={minimo}
          onChange={(e) => setMinimo(e.target.checked)}
          className="h-5 w-5"
        />
        Treino mínimo (hoje foi o possível)
      </label>

      {estado.erro && (
        <p role="alert" className="text-sm text-red-400">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || !modalidade}
        className="w-full rounded-lg bg-neutral-100 px-4 py-3 font-semibold text-neutral-950 disabled:opacity-50"
      >
        {enviando ? "Enviando..." : "Fazer check-in"}
      </button>
    </form>
  );
}

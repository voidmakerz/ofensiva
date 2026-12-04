"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/cliente";
import { comprimirImagem } from "@/lib/imagem/comprimir";
import { MODALIDADES, type Modalidade } from "@/lib/modalidades";
import { salvarPerfil, type EstadoPerfil } from "@/app/boas-vindas/acoes";

const campo =
  "w-full rounded-lg border border-neutral-700 bg-neutral-900 px-4 py-3 text-lg outline-none focus:border-neutral-400";

type Props = {
  userId: string;
  proximo: string;
  nomeInicial: string;
  modalidadeInicial: Modalidade | null;
  fotoUrlInicial: string | null;
};

export function FormularioPerfil({
  userId,
  proximo,
  nomeInicial,
  modalidadeInicial,
  fotoUrlInicial,
}: Props) {
  // Nome controlado: o React 19 limpa campos não controlados quando a action termina.
  const [nome, setNome] = useState(nomeInicial);
  const [modalidade, setModalidade] = useState<Modalidade | null>(modalidadeInicial);
  const [previa, setPrevia] = useState<string | null>(fotoUrlInicial);
  const urlLocal = useRef<string | null>(null);

  // Troca a prévia e libera a URL local (blob) anterior.
  function mostrarPrevia(arquivo: File | null) {
    if (urlLocal.current) URL.revokeObjectURL(urlLocal.current);
    urlLocal.current = arquivo ? URL.createObjectURL(arquivo) : null;
    setPrevia(urlLocal.current ?? fotoUrlInicial);
  }

  useEffect(
    () => () => {
      if (urlLocal.current) URL.revokeObjectURL(urlLocal.current);
    },
    [],
  );

  // Comprime e envia a foto no navegador; o servidor só recebe o caminho.
  const [estado, enviar, enviando] = useActionState(
    async (anterior: EstadoPerfil, formData: FormData): Promise<EstadoPerfil> => {
      const arquivo = formData.get("foto");
      formData.delete("foto");
      if (arquivo instanceof File && arquivo.size > 0) {
        try {
          const comprimida = await comprimirImagem(arquivo, "avatar");
          const caminho = `${userId}/${crypto.randomUUID()}.jpg`;
          const { error } = await criarClienteNavegador()
            .storage.from("avatares")
            .upload(caminho, comprimida, { contentType: "image/jpeg" });
          if (error) throw error;
          formData.set("foto_path", caminho);
        } catch {
          mostrarPrevia(null);
          return { erro: "Não foi possível enviar a foto. Tente outra ou salve sem foto." };
        }
      }
      const resultado = await salvarPerfil(anterior, formData);
      // Com erro, o React limpa o campo de arquivo: a prévia volta para a foto salva,
      // para ninguém salvar de novo achando que a foto nova continua escolhida.
      if (resultado.erro) mostrarPrevia(null);
      return resultado;
    },
    { erro: null },
  );

  return (
    <form action={enviar} className="flex flex-col gap-5">
      <input type="hidden" name="proximo" value={proximo} />
      <input type="hidden" name="modalidade" value={modalidade ?? ""} />

      <div className="flex flex-col gap-2">
        <label htmlFor="nome" className="text-sm text-neutral-300">
          Seu nome
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          autoComplete="given-name"
          maxLength={40}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          required
          className={campo}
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
        <label htmlFor="foto" className="text-sm text-neutral-300">
          Foto (opcional)
        </label>
        {previa && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previa} alt="Prévia da foto" className="h-24 w-24 rounded-full object-cover" />
        )}
        <input
          id="foto"
          name="foto"
          type="file"
          accept="image/*"
          onChange={(e) => {
            mostrarPrevia(e.target.files?.[0] ?? null);
          }}
          className="text-sm text-neutral-300 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-800 file:px-4 file:py-2 file:text-neutral-100"
        />
      </div>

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
        {enviando ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}

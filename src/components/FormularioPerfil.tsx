"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { criarClienteNavegador } from "@/lib/supabase/cliente";
import { comprimirImagem } from "@/lib/imagem/comprimir";
import { MODALIDADES, type Modalidade } from "@/lib/modalidades";
import { salvarPerfil, type EstadoPerfil } from "@/app/boas-vindas/acoes";
import { Icone, ICONE_MODALIDADE } from "@/components/Icone";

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
        <label htmlFor="nome" className="rotulo">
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
          className="campo"
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="rotulo mb-2">O que você mais treina?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODALIDADES.map((m) => (
            <button
              key={m.valor}
              type="button"
              aria-pressed={modalidade === m.valor}
              onClick={() => setModalidade(m.valor)}
              className="opcao"
            >
              <Icone nome={ICONE_MODALIDADE[m.valor] ?? "estrela"} className="h-6 w-6" />
              {m.rotulo}
            </button>
          ))}
        </div>
      </fieldset>

      <label
        htmlFor="foto"
        className="flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-borda-controle p-3 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brasa"
      >
        {previa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previa} alt="Prévia da foto" className="h-16 w-16 rounded-full border-2 border-brasa object-cover" />
        ) : (
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-superficie-2 text-apoio">
            <Icone nome="camera" className="h-7 w-7" />
          </span>
        )}
        <span className="flex flex-col">
          <span className="rotulo">{previa ? "Trocar foto" : "Escolher foto"}</span>
          <span className="text-sm font-semibold text-apoio">Opcional. É assim que o grupo te vê.</span>
        </span>
        <input
          id="foto"
          name="foto"
          type="file"
          accept="image/*"
          onChange={(e) => {
            mostrarPrevia(e.target.files?.[0] ?? null);
          }}
          className="sr-only"
        />
      </label>

      {estado.erro && (
        <p role="alert" className="mensagem-erro">
          {estado.erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando || !modalidade}
        className="botao-principal"
      >
        {enviando ? "Salvando..." : "Salvar"}
      </button>
    </form>
  );
}

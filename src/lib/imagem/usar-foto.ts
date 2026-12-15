"use client";

import { useEffect, useRef, useState } from "react";
import { comprimirImagem } from "./comprimir";
import { ErroFoto, mensagemErroFoto, type TipoImagem } from "./formato";
import { classificarPistas, lerPistasDoArquivo, type OrigemFoto, type PistasFoto } from "./pistas";

export type SituacaoFoto = "vazia" | "preparando" | "pronta" | "erro";

// Prepara a foto assim que ela é escolhida (o erro aparece na hora, não só ao enviar) e guarda o
// JPEG pronto: se o envio falhar, a pessoa tenta de novo sem escolher a foto outra vez.
export function useFoto(tipo: TipoImagem) {
  const [situacao, setSituacao] = useState<SituacaoFoto>("vazia");
  const [previa, setPrevia] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const pronta = useRef<Promise<Blob> | null>(null);
  // Pistas da foto do check-in, lidas do arquivo original (a compressão apaga esses dados).
  const [pistas, setPistas] = useState<PistasFoto | null>(null);
  const pistasProntas = useRef<Promise<PistasFoto | null> | null>(null);
  const urlPrevia = useRef<string | null>(null);
  const vivo = useRef(true);

  function trocarPrevia(blob: Blob | null) {
    if (urlPrevia.current) URL.revokeObjectURL(urlPrevia.current);
    urlPrevia.current = blob ? URL.createObjectURL(blob) : null;
    setPrevia(urlPrevia.current);
  }

  useEffect(
    () => {
      vivo.current = true; // o modo estrito monta, desmonta e monta de novo
      return () => {
        vivo.current = false;
        if (urlPrevia.current) URL.revokeObjectURL(urlPrevia.current);
      };
    },
    [],
  );

  function escolher(arquivo: File | null | undefined, origem?: OrigemFoto) {
    if (!arquivo) return;
    setErro(null);
    setPistas(null);
    if (tipo === "checkin" && origem) {
      const agora = new Date();
      const lendo = lerPistasDoArquivo(arquivo).then((leitura) =>
        classificarPistas({ origem, leitura, modificadaEm: arquivo.lastModified, agora }),
      );
      pistasProntas.current = lendo;
      lendo.then((p) => {
        if (vivo.current && pistasProntas.current === lendo) setPistas(p);
      });
    } else {
      pistasProntas.current = null;
    }
    setSituacao("preparando");
    const promessa = comprimirImagem(arquivo, tipo);
    pronta.current = promessa;
    promessa.then(
      (blob) => {
        if (!vivo.current || pronta.current !== promessa) return; // saiu da tela ou trocou a foto
        trocarPrevia(blob);
        setSituacao("pronta");
      },
      (e: unknown) => {
        if (!vivo.current || pronta.current !== promessa) return;
        pronta.current = null;
        trocarPrevia(null);
        setErro(e instanceof ErroFoto ? e.message : mensagemErroFoto("formato"));
        setSituacao("erro");
      },
    );
  }

  // O JPEG pronto, ou null se nenhuma foto foi escolhida. Lança ErroFoto se o preparo falhou.
  async function obter(): Promise<Blob | null> {
    return pronta.current ? pronta.current : null;
  }

  async function obterPistas(): Promise<PistasFoto | null> {
    return pistasProntas.current ? pistasProntas.current : null;
  }

  function limpar() {
    pronta.current = null;
    pistasProntas.current = null;
    setPistas(null);
    trocarPrevia(null);
    setErro(null);
    setSituacao("vazia");
  }

  return { situacao, previa, erro, pistas, escolher, obter, obterPistas, limpar };
}

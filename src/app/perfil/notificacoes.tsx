"use client";

import { useEffect, useState } from "react";
import { chaveEmBytes, mesmaChave, registrarServiceWorker as registrar } from "@/lib/push-cliente";
import { inscricaoEhMinha, removerInscricaoPush, salvarInscricaoPush } from "./acoes";

type Situacao = "carregando" | "sem-suporte" | "instalar-iphone" | "bloqueado" | "desligado" | "ligado";

// O iPad (iPadOS 13+) se apresenta como Mac: a diferença é a tela de toque.
function ehIos() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function instalado() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function Notificacoes() {
  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    async function verificar(): Promise<Situacao> {
      const suporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      if (!suporta) return ehIos() && !instalado() ? "instalar-iphone" : "sem-suporte";
      if (Notification.permission === "denied") return "bloqueado";
      const registro = await registrar();
      const inscricao = await registro.pushManager.getSubscription();
      // "Ligado" só se a inscrição deste navegador for desta conta (aparelho compartilhado).
      return inscricao && (await inscricaoEhMinha(inscricao.endpoint)) ? "ligado" : "desligado";
    }
    verificar()
      .then((s) => ativo && setSituacao(s))
      .catch(() => ativo && setSituacao("sem-suporte"));
    return () => {
      ativo = false;
    };
  }, []);

  async function ativar() {
    setErro(null);
    setOcupado(true);
    try {
      const chave = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!chave) throw new Error("As notificações ainda não foram configuradas no servidor.");
      const permissao = await Notification.requestPermission();
      if (permissao !== "granted") {
        setSituacao(permissao === "denied" ? "bloqueado" : "desligado");
        return;
      }
      const registro = await registrar();
      let inscricao = await registro.pushManager.getSubscription();
      if (inscricao && !mesmaChave(inscricao, chave)) {
        await inscricao.unsubscribe(); // feita com uma chave VAPID antiga
        inscricao = null;
      }
      inscricao ??= await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: chaveEmBytes(chave),
      });
      const json = inscricao.toJSON();
      const r = await salvarInscricaoPush({
        endpoint: json.endpoint,
        p256dh: json.keys?.p256dh,
        auth: json.keys?.auth,
      });
      if (r.erro) {
        await inscricao.unsubscribe();
        throw new Error(r.erro);
      }
      setSituacao("ligado");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível ativar as notificações.");
    } finally {
      setOcupado(false);
    }
  }

  async function desativar() {
    setErro(null);
    setOcupado(true);
    try {
      const registro = await registrar();
      const inscricao = await registro.pushManager.getSubscription();
      if (inscricao) {
        const r = await removerInscricaoPush(inscricao.endpoint);
        if (r.erro) throw new Error(r.erro);
        await inscricao.unsubscribe();
      }
      setSituacao("desligado");
    } catch {
      setErro("Não foi possível desativar as notificações.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-neutral-400">
        Avisamos só quando alguém do grupo pede força e quando respondem ao seu pedido.
      </p>
      <div aria-live="polite" className="contents">
      {situacao === "carregando" && <p className="text-sm text-neutral-400">Verificando...</p>}
      {situacao === "sem-suporte" && (
        <p className="text-sm text-neutral-300">Este navegador não recebe notificações.</p>
      )}
      {situacao === "instalar-iphone" && (
        <p className="text-sm text-neutral-300">
          No iPhone (iOS 16.4 ou mais novo), as notificações só funcionam com o app instalado: no Safari, toque em
          Compartilhar e depois em &quot;Adicionar à Tela de Início&quot;. Abra o Ofensiva pelo ícone e volte aqui.
        </p>
      )}
      {situacao === "bloqueado" && (
        <p className="text-sm text-neutral-300">
          As notificações estão bloqueadas para este site. Libere nas configurações do navegador e volte aqui.
        </p>
      )}
      {situacao === "desligado" && (
        <button
          type="button"
          onClick={ativar}
          disabled={ocupado}
          className="rounded-lg bg-neutral-100 px-4 py-2 font-medium text-neutral-950 disabled:opacity-50"
        >
          {ocupado ? "Ativando..." : "Ativar notificações"}
        </button>
      )}
      {situacao === "ligado" && (
        <>
          <p className="text-sm text-green-300">Notificações ativadas neste aparelho.</p>
          <button
            type="button"
            onClick={desativar}
            disabled={ocupado}
            className="self-start text-sm text-neutral-400 underline disabled:opacity-50"
          >
            Desativar
          </button>
        </>
      )}
      </div>
      {erro && (
        <p role="alert" className="text-sm text-red-400">
          {erro}
        </p>
      )}
      <p className="text-xs text-neutral-500">
        No iPhone, as notificações precisam do iOS 16.4 ou mais novo e do app instalado na tela de início.
      </p>
    </div>
  );
}

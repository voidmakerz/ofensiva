// Service worker do Ofensiva: só push (D9). Sem cache offline (fica para a Fase 5).

// Todo push precisa virar uma notificação visível (userVisibleOnly): se a mensagem
// vier vazia ou estranha, mostra um aviso genérico em vez de não mostrar nada.
self.addEventListener("push", (event) => {
  let dados = {};
  try {
    dados = event.data ? event.data.json() : {};
  } catch {
    dados = {};
  }
  const valido = dados && typeof dados.titulo === "string";
  const titulo = valido ? dados.titulo : "Ofensiva";
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: valido && typeof dados.corpo === "string" ? dados.corpo : "Tem novidade no seu grupo.",
      icon: "/icon/192",
      badge: "/icon/192",
      tag: valido ? undefined : "ofensiva",
      data: { url: valido && typeof dados.url === "string" ? dados.url : "/" },
    }),
  );
});

// Ao tocar: volta para uma janela aberta do app ou abre uma nova. Só caminhos do próprio app.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = new URL(event.notification.data?.url ?? "/", self.location.origin);
  const url = destino.origin === self.location.origin ? destino.href : self.location.origin + "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (janelas) => {
      const janela = janelas.find((j) => new URL(j.url).origin === self.location.origin && "focus" in j);
      if (!janela) return self.clients.openWindow(url);
      const focada = await janela.focus();
      // navigate() falha em janelas que este service worker não controla: aí só o foco basta.
      if (focada && focada.url !== url && "navigate" in focada) await focada.navigate(url).catch(() => {});
      return focada;
    }),
  );
});

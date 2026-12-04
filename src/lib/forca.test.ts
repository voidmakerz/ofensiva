import { describe, expect, it } from "vitest";
import { endpointPushValido, linkWhatsApp, mensagemPedido, mensagemResposta } from "./forca";

describe("linkWhatsApp", () => {
  it("abre o wa.me com o texto pronto e o link do app", () => {
    const link = linkWhatsApp("https://ofensiva.app");
    expect(link.startsWith("https://wa.me/?text=")).toBe(true);
    const texto = decodeURIComponent(link.slice("https://wa.me/?text=".length));
    expect(texto).toContain("https://ofensiva.app");
    expect(texto).toMatch(/desanimad/);
  });
});

describe("mensagens de push", () => {
  it("avisa o grupo do pedido sem expor nada além do nome", () => {
    expect(mensagemPedido("Ana")).toEqual({
      titulo: "Ana pediu força 💪",
      corpo: "Tá desanimada(o) hoje. Manda uma mensagem curta para dar um gás!",
      url: "/",
    });
  });

  it("leva a resposta para quem pediu", () => {
    expect(mensagemResposta("Bruno", "Bora!")).toEqual({ titulo: "Bruno te deu força", corpo: "Bora!", url: "/" });
  });
});

describe("endpointPushValido", () => {
  it("aceita só os serviços de push dos navegadores, em https", () => {
    expect(endpointPushValido("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(endpointPushValido("https://updates.push.services.mozilla.com/wpush/v2/abc")).toBe(true);
    expect(endpointPushValido("https://web.push.apple.com/abc")).toBe(true);
    expect(endpointPushValido("https://wns2-bl2p.notify.windows.com/w/?token=abc")).toBe(true);
  });

  it("recusa qualquer outro endereço", () => {
    expect(endpointPushValido("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
    expect(endpointPushValido("https://fcm.googleapis.com.evil.com/x")).toBe(false);
    expect(endpointPushValido("https://169.254.169.254/latest")).toBe(false);
    expect(endpointPushValido("https://localhost/x")).toBe(false);
    expect(endpointPushValido("https://fcm.googleapis.com/" + "a".repeat(1000))).toBe(false);
  });
});

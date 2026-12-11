import { describe, expect, it } from "vitest";
import { comoInstalar } from "./instalar";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Version/17.5 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.5 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36";

describe("comoInstalar", () => {
  it("não mostra nada quando o app já está instalado", () => {
    expect(comoInstalar({ ua: ANDROID, toques: 5, instalado: true, temPrompt: true })).toBe("nada");
    expect(comoInstalar({ ua: IPHONE, toques: 5, instalado: true, temPrompt: false })).toBe("nada");
  });
  it("usa o botão quando o navegador oferece a instalação", () => {
    expect(comoInstalar({ ua: ANDROID, toques: 5, instalado: false, temPrompt: true })).toBe("botao");
  });
  it("no iPhone e no iPad mostra o passo a passo do Safari", () => {
    expect(comoInstalar({ ua: IPHONE, toques: 5, instalado: false, temPrompt: false })).toBe("ios");
    expect(comoInstalar({ ua: IPAD_DESKTOP, toques: 5, instalado: false, temPrompt: false })).toBe("ios");
  });
  it("Mac com mouse não é iPad", () => {
    expect(comoInstalar({ ua: IPAD_DESKTOP, toques: 0, instalado: false, temPrompt: false })).toBe("nada");
  });
  it("no Android sem o botão, explica pelo menu do navegador", () => {
    expect(comoInstalar({ ua: ANDROID, toques: 5, instalado: false, temPrompt: false })).toBe("menu");
  });
  it("no computador sem o botão não mostra nada", () => {
    expect(comoInstalar({ ua: WINDOWS, toques: 0, instalado: false, temPrompt: false })).toBe("nada");
  });
});

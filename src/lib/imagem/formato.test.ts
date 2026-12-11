import { describe, expect, it } from "vitest";
import { detectarFormato, LIMITES, medidaAlvo, mensagemErroFoto, QUALIDADES } from "./formato";

function bytes(...partes: (number[] | string)[]): Uint8Array {
  const lista: number[] = [];
  for (const p of partes) {
    if (typeof p === "string") for (const c of p) lista.push(c.charCodeAt(0));
    else lista.push(...p);
  }
  return new Uint8Array(lista);
}

// Caixa "ftyp" do HEIF/AVIF: tamanho (4 bytes), "ftyp", marca principal, versão e marcas compatíveis.
function ftyp(principal: string, compativeis: string[]): Uint8Array {
  const tamanho = 16 + 4 * compativeis.length;
  return bytes([0, 0, 0, tamanho], "ftyp", principal, [0, 0, 0, 0], compativeis.join(""));
}

describe("detectarFormato", () => {
  it("reconhece JPEG, PNG, GIF, BMP e WebP pelos primeiros bytes", () => {
    expect(detectarFormato(bytes([0xff, 0xd8, 0xff, 0xe1]))).toBe("jpeg");
    expect(detectarFormato(bytes([0x89], "PNG", [0x0d, 0x0a, 0x1a, 0x0a]))).toBe("png");
    expect(detectarFormato(bytes("GIF89a"))).toBe("gif");
    expect(detectarFormato(bytes("BM", [0, 0, 0, 0]))).toBe("bmp");
    expect(detectarFormato(bytes("RIFF", [1, 2, 3, 4], "WEBPVP8 "))).toBe("webp");
  });

  it("reconhece HEIC do iPhone e do Samsung pelas marcas da caixa ftyp", () => {
    expect(detectarFormato(ftyp("heic", ["mif1", "heic"]))).toBe("heic");
    expect(detectarFormato(ftyp("heix", ["mif1"]))).toBe("heic");
    expect(detectarFormato(ftyp("mif1", ["heic", "miaf"]))).toBe("heic");
    expect(detectarFormato(ftyp("hevc", []))).toBe("heic");
  });

  it("AVIF não é confundido com HEIC, mesmo com a marca mif1", () => {
    expect(detectarFormato(ftyp("avif", ["mif1", "miaf"]))).toBe("avif");
    expect(detectarFormato(ftyp("mif1", ["avif", "miaf"]))).toBe("avif");
  });

  it("arquivo curto, vazio ou de outro tipo é desconhecido", () => {
    expect(detectarFormato(new Uint8Array())).toBe("desconhecido");
    expect(detectarFormato(bytes([0xff]))).toBe("desconhecido");
    expect(detectarFormato(bytes("%PDF-1.7"))).toBe("desconhecido");
    expect(detectarFormato(ftyp("isom", ["mp41"]))).toBe("desconhecido");
  });
});

describe("medidaAlvo", () => {
  it("reduz o lado maior até o limite, mantendo a proporção", () => {
    expect(medidaAlvo(4000, 3000, 1280)).toEqual({ largura: 1280, altura: 960 });
    expect(medidaAlvo(3000, 4000, 1280)).toEqual({ largura: 960, altura: 1280 });
  });

  it("não aumenta foto pequena", () => {
    expect(medidaAlvo(800, 600, 1280)).toEqual({ largura: 800, altura: 600 });
  });

  it("panorama muito estreito nunca fica com lado zero", () => {
    expect(medidaAlvo(20000, 10, 1280)).toEqual({ largura: 1280, altura: 1 });
  });
});

describe("limites e qualidades", () => {
  it("avatar: até 512 px e 100 KB; check-in: até 1280 px e 200 KB (o bucket aceita até 1 MB)", () => {
    expect(LIMITES.avatar).toEqual({ lado: 512, bytes: 100 * 1024 });
    expect(LIMITES.checkin).toEqual({ lado: 1280, bytes: 200 * 1024 });
  });

  it("tenta qualidades decrescentes", () => {
    expect([...QUALIDADES].sort((a, b) => b - a)).toEqual([...QUALIDADES]);
    expect(QUALIDADES.every((q) => q > 0 && q < 1)).toBe(true);
  });
});

describe("mensagemErroFoto", () => {
  it("explica o que fazer em cada falha", () => {
    expect(mensagemErroFoto("formato")).toMatch(/formato/i);
    expect(mensagemErroFoto("leitura")).toMatch(/nuvem/i);
    expect(mensagemErroFoto("tamanho")).toMatch(/outra foto/i);
    expect(mensagemErroFoto("envio")).toMatch(/internet/i);
  });
});

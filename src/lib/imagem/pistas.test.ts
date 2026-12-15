import { describe, expect, it } from "vitest";
import { classificarPistas, dataIsoValida, lerPistas } from "./pistas";

function ascii(texto: string): number[] {
  return [...texto].map((c) => c.charCodeAt(0));
}

// Monta um bloco TIFF mínimo (o miolo do EXIF) com a data da foto.
// IFD0: Make (0x010F) e o ponteiro para o IFD do EXIF (0x8769); IFD do EXIF: DateTimeOriginal (0x9003).
function tiff(data: string | null, littleEndian = true): number[] {
  const u16 = (n: number) => (littleEndian ? [n & 0xff, n >> 8] : [n >> 8, n & 0xff]);
  const u32 = (n: number) =>
    littleEndian
      ? [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, n >>> 24]
      : [n >>> 24, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
  const cabecalho = [...(littleEndian ? ascii("II") : ascii("MM")), ...u16(42), ...u32(8)];
  // IFD0 em 8: 2 entradas (2 + 24 + 4 = 30 bytes) -> IFD do EXIF em 38, texto "Make" depois.
  const make = ascii("Acme\0");
  const ifdExif = 38;
  const textoMake = ifdExif + 18; // IFD do EXIF: 2 + 12 + 4 = 18 bytes
  const textoData = textoMake + make.length;
  const ifd0 = [
    ...u16(2),
    ...u16(0x010f), ...u16(2), ...u32(make.length), ...u32(textoMake),
    ...u16(0x8769), ...u16(4), ...u32(1), ...u32(ifdExif),
    ...u32(0),
  ];
  const dataBytes = data ? ascii(`${data}\0`) : ascii("\0");
  const exif = [
    ...u16(1),
    ...u16(0x9003), ...u16(2), ...u32(dataBytes.length), ...u32(textoData),
    ...u32(0),
  ];
  return [...cabecalho, ...ifd0, ...exif, ...make, ...dataBytes];
}

function jpegComExif(miolo: number[]): Uint8Array {
  const app1 = [...ascii("Exif\0\0"), ...miolo];
  const tamanho = app1.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, tamanho >> 8, tamanho & 0xff, ...app1, 0xff, 0xd9]);
}

describe("lerPistas", () => {
  it("lê a data da foto do EXIF (little e big endian)", () => {
    expect(lerPistas(jpegComExif(tiff("2026:12:11 07:30:00")))).toEqual({
      temExif: true,
      dataFoto: "2026-12-11",
      marcaIa: false,
    });
    expect(lerPistas(jpegComExif(tiff("2026:12:03 18:00:00", false))).dataFoto).toBe("2026-12-03");
  });

  it("EXIF sem data: tem dados da câmera, mas a data fica em branco", () => {
    expect(lerPistas(jpegComExif(tiff(null)))).toEqual({ temExif: true, dataFoto: null, marcaIa: false });
  });

  it("data inválida no EXIF é ignorada", () => {
    expect(lerPistas(jpegComExif(tiff("0000:00:00 00:00:00"))).dataFoto).toBeNull();
    expect(lerPistas(jpegComExif(tiff("2026:13:40 00:00:00"))).dataFoto).toBeNull();
    // 31/02 não existe: o banco recusaria e o check-in falharia
    expect(lerPistas(jpegComExif(tiff("2026:02:31 10:00:00"))).dataFoto).toBeNull();
  });

  it("imagem sem EXIF (print, baixada da internet, gerada por IA)", () => {
    expect(lerPistas(new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 4, 0, 0, 0xff, 0xd9]))).toEqual({
      temExif: false,
      dataFoto: null,
      marcaIa: false,
    });
  });

  it("reconhece a marca de imagem feita por IA (C2PA ou XMP)", () => {
    const xmp = new Uint8Array([
      0xff, 0xd8,
      ...ascii('<Iptc4xmpExt:DigitalSourceType>http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia'),
    ]);
    expect(lerPistas(xmp).marcaIa).toBe(true);
    const editada = new Uint8Array(ascii("jumbc2pa...compositeWithTrainedAlgorithmicMedia"));
    expect(lerPistas(editada).marcaIa).toBe(true);
  });

  it("EXIF quebrado não derruba a leitura", () => {
    const quebrado = new Uint8Array([...ascii("Exif\0\0II"), 42, 0, 0xff, 0xff, 0xff, 0x7f]);
    expect(lerPistas(quebrado)).toEqual({ temExif: false, dataFoto: null, marcaIa: false });
  });
});

describe("classificarPistas", () => {
  const agora = new Date("2026-12-11T10:00:00.000Z");
  const semExif = { temExif: false, dataFoto: null, marcaIa: false };

  it("da galeria sem dados da câmera fica marcada", () => {
    expect(classificarPistas({ origem: "galeria", leitura: semExif, modificadaEm: agora.getTime(), agora })).toEqual({
      origem: "galeria",
      fotoData: null,
      semDados: true,
      marcaIa: false,
    });
  });

  it("tirada agora pela câmera não precisa de dados", () => {
    const r = classificarPistas({ origem: "camera", leitura: semExif, modificadaEm: agora.getTime() - 60_000, agora });
    expect(r.semDados).toBe(false);
  });

  it("'Tirar foto' com arquivo antigo e sem dados (computador) fica marcada", () => {
    const umaHora = 60 * 60 * 1000;
    const r = classificarPistas({ origem: "camera", leitura: semExif, modificadaEm: agora.getTime() - umaHora, agora });
    expect(r.semDados).toBe(true);
  });

  it("passa adiante a data e a marca de IA", () => {
    const r = classificarPistas({
      origem: "galeria",
      leitura: { temExif: true, dataFoto: "2026-12-03", marcaIa: true },
      modificadaEm: 0,
      agora,
    });
    expect(r).toEqual({ origem: "galeria", fotoData: "2026-12-03", semDados: false, marcaIa: true });
  });

  it("sem leitura (falhou ao ler o arquivo) não acusa nada", () => {
    expect(classificarPistas({ origem: "galeria", leitura: null, modificadaEm: 0, agora })).toEqual({
      origem: "galeria",
      fotoData: null,
      semDados: false,
      marcaIa: false,
    });
  });
});

describe("dataIsoValida", () => {
  it("só aceita datas que existem", () => {
    expect(dataIsoValida("2026-12-15")).toBe(true);
    expect(dataIsoValida("2024-02-29")).toBe(true);
    expect(dataIsoValida("2026-02-29")).toBe(false);
    expect(dataIsoValida("2026-02-31")).toBe(false);
    expect(dataIsoValida("1900-01-01")).toBe(false);
    expect(dataIsoValida("15/12/2026")).toBe(false);
    expect(dataIsoValida("")).toBe(false);
  });
});

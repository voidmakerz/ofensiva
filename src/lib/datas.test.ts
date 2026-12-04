import { describe, expect, it } from "vitest";
import { dataLocalSP, formatarDia, formatarMomento } from "./datas";

describe("dataLocalSP", () => {
  it("usa o fuso de São Paulo na virada do dia", () => {
    expect(dataLocalSP(new Date("2026-12-07T02:59:59Z"))).toBe("2026-12-06");
    expect(dataLocalSP(new Date("2026-12-07T03:00:00Z"))).toBe("2026-12-07");
  });
});

describe("formatarDia", () => {
  it("mostra dia da semana e data", () => {
    expect(formatarDia("2026-12-07")).toBe("seg, 07/12");
    expect(formatarDia("2026-12-13")).toBe("dom, 13/12");
  });
});

describe("formatarMomento", () => {
  const iso = "2026-12-07T10:42:00Z";
  it("hoje, ontem e data", () => {
    expect(formatarMomento(iso, new Date("2026-12-07T15:00:00Z"))).toBe("Hoje às 07:42");
    expect(formatarMomento(iso, new Date("2026-12-08T15:00:00Z"))).toBe("Ontem às 07:42");
    expect(formatarMomento(iso, new Date("2026-12-10T15:00:00Z"))).toBe("07/12 às 07:42");
  });
});

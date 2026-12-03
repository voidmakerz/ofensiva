import { describe, expect, it } from "vitest";
import { opcoesCompressao } from "./comprimir";

describe("opcoesCompressao", () => {
  it("avatar: 512 px e 0,1 MB em JPEG", () => {
    expect(opcoesCompressao("avatar")).toEqual({
      maxWidthOrHeight: 512,
      maxSizeMB: 0.1,
      fileType: "image/jpeg",
      useWebWorker: true,
    });
  });

  it("checkin: 1280 px e 0,2 MB em JPEG", () => {
    expect(opcoesCompressao("checkin")).toEqual({
      maxWidthOrHeight: 1280,
      maxSizeMB: 0.2,
      fileType: "image/jpeg",
      useWebWorker: true,
    });
  });
});

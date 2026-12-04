import { describe, expect, it } from "vitest";
import { plural } from "./plural";

describe("plural", () => {
  it("singular só com 1", () => {
    expect(plural(1, "dia", "dias")).toBe("1 dia");
    expect(plural(0, "dia", "dias")).toBe("0 dias");
    expect(plural(3, "semana", "semanas")).toBe("3 semanas");
  });
});

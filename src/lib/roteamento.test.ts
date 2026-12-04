import { describe, expect, it } from "vitest";
import { destinoFinal, destinoNoProxy, destinoObrigatorio, rotaComGuarda } from "./roteamento";

const tudo = { logado: true, temPerfil: true, temGrupo: true, temRotina: true };

describe("destinoObrigatorio", () => {
  it("deslogado vai para o login preservando o destino", () => {
    expect(
      destinoObrigatorio({ logado: false, temPerfil: false, temGrupo: false, temRotina: true }, "/convite/K7PQ2M"),
    ).toBe("/entrar?proximo=%2Fconvite%2FK7PQ2M");
  });

  it("logado sem perfil vai para boas-vindas preservando o destino", () => {
    expect(destinoObrigatorio({ logado: true, temPerfil: false, temGrupo: false, temRotina: true }, "/")).toBe(
      "/boas-vindas?proximo=%2F",
    );
  });

  it("com perfil e sem grupo vai para /grupo", () => {
    expect(destinoObrigatorio({ logado: true, temPerfil: true, temGrupo: false, temRotina: true }, "/")).toBe(
      "/grupo",
    );
  });

  it("com perfil e sem grupo pode ver o convite", () => {
    expect(
      destinoObrigatorio({ logado: true, temPerfil: true, temGrupo: false, temRotina: true }, "/convite/K7PQ2M"),
    ).toBeNull();
  });

  it("com perfil e sem grupo pode ver /grupo", () => {
    expect(
      destinoObrigatorio({ logado: true, temPerfil: true, temGrupo: false, temRotina: true }, "/grupo"),
    ).toBeNull();
  });

  it("com tudo, não redireciona", () => {
    expect(destinoObrigatorio(tudo, "/")).toBeNull();
  });

  it("removido do grupo em /perfil vai para /grupo", () => {
    expect(destinoObrigatorio({ logado: true, temPerfil: true, temGrupo: false, temRotina: true }, "/perfil")).toBe(
      "/grupo",
    );
  });

  it("não trata caminhos parecidos como /grupo ou /convite", () => {
    const s = { logado: true, temPerfil: true, temGrupo: false, temRotina: true };
    expect(destinoObrigatorio(s, "/grupos")).toBe("/grupo");
    expect(destinoObrigatorio(s, "/convites/X")).toBe("/grupo");
  });

  it("o proximo preservado sobrevive ao encadeamento convite -> login -> perfil", () => {
    const url1 = destinoObrigatorio(
      { logado: false, temPerfil: false, temGrupo: false, temRotina: true },
      "/convite/K7PQ2M",
    )!;
    const proximo1 = new URL(url1, "http://x").searchParams.get("proximo");
    expect(proximo1).toBe("/convite/K7PQ2M");
    const url2 = destinoObrigatorio({ logado: true, temPerfil: false, temGrupo: false, temRotina: true }, proximo1!)!;
    expect(new URL(url2, "http://x").searchParams.get("proximo")).toBe("/convite/K7PQ2M");
  });
});

describe("rotina obrigatória", () => {
  const semRotina = { logado: true, temPerfil: true, temGrupo: true, temRotina: false };

  it("com grupo e sem rotina vai para /rotina preservando o destino", () => {
    expect(destinoObrigatorio(semRotina, "/")).toBe("/rotina?proximo=%2F");
  });

  it("sem rotina ainda pode ver /perfil, /grupo, /rotina e convites", () => {
    expect(destinoObrigatorio(semRotina, "/perfil")).toBeNull();
    expect(destinoObrigatorio(semRotina, "/grupo")).toBeNull();
    expect(destinoObrigatorio(semRotina, "/rotina")).toBeNull();
    expect(destinoObrigatorio(semRotina, "/convite/K7PQ2M")).toBeNull();
  });

  it("sem grupo, o grupo vem antes da rotina", () => {
    expect(destinoObrigatorio({ ...semRotina, temGrupo: false }, "/")).toBe("/grupo");
  });
});

describe("destinoFinal", () => {
  it("sem pendência, vai para o próprio proximo", () => {
    expect(destinoFinal(tudo, "/perfil")).toBe("/perfil");
    expect(destinoFinal({ logado: true, temPerfil: true, temGrupo: false, temRotina: true }, "/convite/K7PQ2M")).toBe(
      "/convite/K7PQ2M",
    );
  });

  it("já aplica a guarda: nunca devolve uma rota que redirecionaria", () => {
    expect(destinoFinal({ logado: true, temPerfil: false, temGrupo: false, temRotina: true }, "/")).toBe(
      "/boas-vindas?proximo=%2F",
    );
    expect(destinoFinal({ logado: true, temPerfil: true, temGrupo: false, temRotina: true }, "/")).toBe("/grupo");
  });
});

describe("rotaComGuarda", () => {
  it.each(["/", "/checkin", "/feed", "/grupo", "/perfil", "/rotina", "/convite/ABC123", "/rotina?proximo=%2F"])(
    "%s tem guarda",
    (caminho) => {
      expect(rotaComGuarda(caminho)).toBe(true);
    },
  );

  it.each(["/entrar", "/boas-vindas", "/sair", "/_next/static/x.js", "/manifest.webmanifest", "/feedx"])(
    "%s não tem guarda",
    (caminho) => {
      expect(rotaComGuarda(caminho)).toBe(false);
    },
  );
});

describe("destinoNoProxy", () => {
  const semRotina = { logado: true, temPerfil: true, temGrupo: true, temRotina: false };
  const deslogado = { logado: false, temPerfil: false, temGrupo: false, temRotina: false };

  it("POST nunca redireciona", () => {
    expect(destinoNoProxy("POST", "/", semRotina)).toBeNull();
    expect(destinoNoProxy("POST", "/feed", deslogado)).toBeNull();
  });

  it("GET e HEAD redirecionam", () => {
    expect(destinoNoProxy("GET", "/", semRotina)).toBe("/rotina?proximo=%2F");
    expect(destinoNoProxy("HEAD", "/", semRotina)).toBe("/rotina?proximo=%2F");
  });

  it("rota sem guarda devolve null", () => {
    expect(destinoNoProxy("GET", "/entrar", deslogado)).toBeNull();
    expect(destinoNoProxy("GET", "/boas-vindas", { ...semRotina, temPerfil: false })).toBeNull();
  });

  it("sem login em /feed vai para o login", () => {
    expect(destinoNoProxy("GET", "/feed", deslogado)).toBe("/entrar?proximo=%2Ffeed");
  });

  it("sem rotina em /rotina e /perfil devolve null", () => {
    expect(destinoNoProxy("GET", "/rotina", semRotina)).toBeNull();
    expect(destinoNoProxy("GET", "/perfil", semRotina)).toBeNull();
  });

  it("/convite sem grupo devolve null", () => {
    expect(destinoNoProxy("GET", "/convite/ABC", { ...semRotina, temGrupo: false })).toBeNull();
  });

  it("usa só o pathname, ignorando a query", () => {
    expect(destinoNoProxy("GET", "/rotina?proximo=%2F", semRotina)).toBeNull();
    expect(destinoNoProxy("GET", "/feed?x=1", deslogado)).toBe("/entrar?proximo=%2Ffeed");
  });
});

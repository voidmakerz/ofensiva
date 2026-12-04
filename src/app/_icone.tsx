import { ImageResponse } from "next/og";

// D8: ícone simples (o caprichado fica para a Fase 5). Sem emoji: o ImageResponse buscaria a
// fonte de emoji na internet durante o build.
export function desenharIcone(tamanho: number) {
  const anel = Math.round(tamanho * 0.12);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
        }}
      >
        <div
          style={{
            width: tamanho * 0.62,
            height: tamanho * 0.62,
            borderRadius: "50%",
            border: `${anel}px solid #f97316`,
            display: "flex",
          }}
        />
      </div>
    ),
    { width: tamanho, height: tamanho },
  );
}

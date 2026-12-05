import type { MetadataRoute } from "next";

// D8: manifest mínimo. No iPhone, o push só funciona com o app instalado na tela inicial.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ofensiva",
    short_name: "Ofensiva",
    description: "A ofensiva de treinos do seu grupo.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#15110e",
    theme_color: "#15110e",
    lang: "pt-BR",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}

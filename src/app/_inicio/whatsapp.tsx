"use client";

import { linkWhatsApp } from "@/lib/forca";

// O link do app depende do endereço em uso (local, teste ou produção): sai do navegador.
export function CompartilharWhatsApp() {
  return (
    <button
      type="button"
      onClick={() => window.open(linkWhatsApp(window.location.origin), "_blank", "noopener,noreferrer")}
      className="rounded-lg border border-green-800 px-4 py-2 text-sm text-green-300"
    >
      Chamar alguém no WhatsApp
    </button>
  );
}

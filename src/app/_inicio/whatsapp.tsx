"use client";

import { Icone } from "@/components/Icone";
import { linkWhatsApp } from "@/lib/forca";

// O link do app depende do endereço em uso (local, teste ou produção): sai do navegador.
export function CompartilharWhatsApp() {
  return (
    <button
      type="button"
      onClick={() => window.open(linkWhatsApp(window.location.origin), "_blank", "noopener,noreferrer")}
      className="flex items-center justify-center gap-2 rounded-2xl border-2 border-verde/40 px-4 py-3 font-extrabold text-verde"
    >
      <Icone nome="whatsapp" className="h-5 w-5" />
      Chamar alguém no WhatsApp
    </button>
  );
}

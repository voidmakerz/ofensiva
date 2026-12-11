"use client";

import { useEffect } from "react";
import { escutarInstalacao } from "@/lib/instalar-cliente";

// Fica no layout raiz: começa a escutar o pedido de instalação em qualquer página.
export function OuvinteInstalar() {
  useEffect(() => {
    escutarInstalacao();
  }, []);
  return null;
}

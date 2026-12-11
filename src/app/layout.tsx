import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito } from "next/font/google";
import { OuvinteInstalar } from "@/components/OuvinteInstalar";
import "./globals.css";

// Baloo 2 nos títulos (arredondada, com energia) e Nunito no texto. Servidas pelo próprio app.
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-baloo", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });

export const metadata: Metadata = {
  title: "Ofensiva",
  description: "Mantenha sua ofensiva de treinos com o grupo.",
};

export const viewport: Viewport = {
  themeColor: "#15110e",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className={`h-full antialiased ${baloo.variable} ${nunito.variable}`}>
      <body className="flex min-h-full flex-col bg-fundo font-sans text-texto">
        <OuvinteInstalar />
        {children}
      </body>
    </html>
  );
}

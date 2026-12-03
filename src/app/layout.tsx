import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ofensiva",
  description: "Mantenha sua ofensiva de treinos com o grupo.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-neutral-950 text-neutral-100">
        {children}
      </body>
    </html>
  );
}

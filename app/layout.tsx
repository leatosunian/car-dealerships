import type { Metadata } from "next";
import { Inter, Onest } from "next/font/google";
import "@/app/globals.css";
import SessionWrapper from "@/components/SessionWrapper";

const inter = Inter({ subsets: ["latin"], display: "swap" });
// Onest se carga aca y no en el layout del admin porque los dialogs y selects de Radix
// se montan en un portal directo en el body. Si la variable viviera en un div del admin,
// esos portales no la verian y quedarian con otra fuente.
const onest = Onest({ subsets: ["latin"], display: "swap", variable: "--font-onest" });

export const metadata: Metadata = {
  title: "Concesionaria | Inicio",
  description: "Encuentra el auto de tus sueños al mejor precio.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <SessionWrapper>
      <html lang="es" suppressHydrationWarning>
        <body className={`${inter.className} ${onest.variable}`} suppressHydrationWarning>{children}</body>
      </html>
    </SessionWrapper>
  );
}

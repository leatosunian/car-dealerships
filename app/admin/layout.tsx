import type { Metadata } from "next";
import "@/app/globals.css";
import "./grafito.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    default: `Panel | ${site.fullName}`,
    template: `%s | Panel ${site.name}`,
  },
  description: "Panel de administración",
};

// Layout de todo /admin, login incluido. El div .gf activa la paleta Grafito (ver grafito.css).
// El tema queda forzado en claro: Grafito ya trae su parte oscura (el rail y las hojas negras),
// y el modo oscuro viejo dejaba los formularios grandes con colores que no combinan.
export default function Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ThemeProvider attribute="class" forcedTheme="light" disableTransitionOnChange>
      <div className="gf">{children}</div>
      <Toaster />
    </ThemeProvider>
  );
}

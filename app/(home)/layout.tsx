import type { Metadata } from "next";
import { Onest } from "next/font/google";
import "@/app/globals.css";
import "./ribera.css";
import "./motion.css";
import { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import MobileBar from "@/components/site/MobileBar";
import IntroLoader from "@/components/site/IntroLoader";
import MotionFx from "@/components/site/MotionFx";
import { site } from "@/lib/site";

const onest = Onest({ subsets: ["latin"], display: "swap", variable: "--font-onest" });

export const metadata: Metadata = {
  title: {
    default: `${site.fullName} | 0km y usados seleccionados`,
    template: `%s | ${site.fullName}`,
  },
  description: "0km de todas las marcas, usados revisados uno por uno, toma de usados y financiación en el día.",
};

// Script que corre apenas el navegador lee el HTML, antes de pintar y antes de que cargue React.
// Tiene que ser asi porque decide cosas que se ven en el primer cuadro; si esperara a React,
// primero se veria la pagina entera y despues aparecerian el loader o las animaciones de golpe.
// Pone dos clases en el html:
// rb-js: avisa que hay JS, entonces motion.css puede esconder lo que despues aparece al scrollear.
// rb-loading: muestra el loader de entrada, solo si en esta pestaña todavia no se vio
// (sessionStorage rb-intro) o si la URL trae ?intro, que sirve para volver a verlo a mano.
// Tiene dos seguros por si el JS del sitio no llega nunca: a los 6 s, si MotionFx no avisó que
// arranco, saca rb-js para que no quede contenido invisible; y a los 9 s saca rb-loading para que
// el loader no tape la pagina para siempre. El try es porque sessionStorage tira error con
// las cookies bloqueadas en algunos navegadores.
const bootScript = `(function(){try{var d=document.documentElement,w=window;d.classList.add("rb-js");
if(!sessionStorage.getItem("rb-intro")||/[?&]intro\\b/.test(location.search)){d.classList.add("rb-loading");setTimeout(function(){d.classList.remove("rb-loading")},9000)}
setTimeout(function(){if(!w.__rbFx){w.__rbFxOff=true;d.classList.remove("rb-js")}},6000)}catch(e){}})()`;

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`rb relative min-h-screen ${onest.variable}`}>
      <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      <IntroLoader />
      <MotionFx />
      <SiteHeader />
      <Suspense>{children}</Suspense>
      <SiteFooter />
      <MobileBar />
      <Toaster />
      {/* Capa donde se montan los menus desplegables (components/site/Select.tsx). Esta adentro de .rb
          para heredar colores y tipografia, pero en ribera.css le saca el zoom de la escala por alto,
          porque Radix calcula la posicion del menu en px de pantalla y con zoom quedaba corrido. */}
      <div className="rb-portal" />
    </div>
  );
}

"use client";
import { useEffect } from "react";

// A diferencia del layout, el template se vuelve a montar en cada navegación:
// eso dispara la animación de entrada de la página nueva (header y footer quedan fijos).
//
// Ademas avisa cuando la pagina ya esta hidratada. Hace falta porque en el layout la pagina va
// adentro de un Suspense, y React la hidrata en una pasada aparte, despues del header, el footer
// y MotionFx. Si MotionFx le escribiera estilos o clases al HTML del servidor antes de esa pasada
// (el --plx del parallax, por ejemplo), React ve atributos distintos a los que espera y tira el
// error de hidratacion. Los efectos de un componente corren cuando todo lo de adentro ya se monto,
// asi que este useEffect es el momento justo para darle luz verde.
// Deja la bandera en window ademas del evento por si MotionFx arranca despues (llegando desde el admin).
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    (window as Window & { __rbPageReady?: boolean }).__rbPageReady = true;
    window.dispatchEvent(new Event("rb:page-ready"));
  }, []);

  return <div className="page-enter">{children}</div>;
}

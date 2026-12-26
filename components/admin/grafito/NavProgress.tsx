"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

// Barra fina arriba de todo que avisa que se esta cambiando de pantalla.
// El App Router no tiene un evento de "empezo la navegacion", asi que se escucha el click
// en cualquier link interno: ahi arranca la barra, y cuando cambia la ruta se completa y se va.
// Mientras tanto avanza sola hasta 85% y se queda esperando, como hacen la mayoria de los sitios.
export default function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      // Ctrl, Cmd o la rueda abren en otra pestaña, ahi no hay que mostrar nada.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      // Un link a la misma pantalla (o a un #ancla) no navega, asi que tampoco hay barra.
      if (url.pathname === location.pathname && url.search === location.search) return;
      setPhase("loading");
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    // Llego la pantalla nueva: se completa la barra y a los 350ms se esconde.
    setPhase((p) => (p === "loading" ? "done" : p));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setPhase("idle"), 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [pathname, search]);

  return (
    <AnimatePresence>
      {phase !== "idle" && (
        <motion.div
          key="bar"
          className="gf-progress"
          role="progressbar"
          aria-label="Cargando pantalla"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={phase === "loading" ? { scaleX: 0.85, transition: { duration: 2.4, ease: [0.1, 0.6, 0.2, 1] } } : { scaleX: 1, transition: { duration: 0.2 } }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        />
      )}
    </AnimatePresence>
  );
}

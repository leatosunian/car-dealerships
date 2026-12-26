"use client";

import React from "react";
import { motion } from "framer-motion";
import { Mark } from "@/components/site/icons";

// Pantalla de carga completa del panel: hoja grafito con la marca y una barra que barre.
// La usan el login (mientras valida y entra) y cualquier accion que bloquee toda la pantalla,
// por ejemplo guardar un vehiculo con fotos. label es el texto de abajo, por defecto "Cargando".
// Aparece con un fundido corto para que si la carga dura 100ms no se vea un parpadeo negro.
const LoaderFullscreen = ({ label = "Cargando" }: { label?: string }) => {
  return (
    <motion.div
      className="gf-fs"
      role="status"
      aria-live="polite"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, delay: 0.08 }}
    >
      {/* El span solo lleva la animacion de entrada; el dibujo es el mismo Mark del sitio */}
      <motion.span
        style={{ display: "flex" }}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
      >
        <Mark size={56} radius={16} bg="var(--mist)" />
      </motion.span>
      <div className="gf-fs-bar" aria-hidden="true">
        <i />
      </div>
      <p>{label}</p>
    </motion.div>
  );
};
export default LoaderFullscreen;

"use client";

import { motion } from "framer-motion";

// Next vuelve a montar el template en cada navegacion (el layout no), asi que es el lugar
// para la transicion entre vistas: la pantalla nueva entra con un fundido y sube 10px.
// No hay animacion de salida porque el App Router saca la vista vieja de golpe; con la
// entrada corta (0.35s) y la barra de progreso de arriba el cambio igual se siente suave.
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

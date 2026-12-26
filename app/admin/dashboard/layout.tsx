import React, { Suspense } from "react";
import Sidebar from "@/components/admin/grafito/Sidebar";
import NavProgress from "@/components/admin/grafito/NavProgress";

// Marco de todas las pantallas del panel: rail a la izquierda y la vista a la derecha.
// La animacion de entrada de cada vista no esta aca sino en template.tsx, porque el layout
// no se vuelve a montar al navegar y el template si.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="gf-shell">
      {/* NavProgress lee los search params, y Next pide que eso vaya adentro de un Suspense. */}
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <Sidebar />
      <main className="gf-main" id="contenido">
        {children}
      </main>
    </div>
  );
}

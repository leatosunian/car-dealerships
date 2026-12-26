import { Skeleton } from "@/components/admin/grafito/ui";

// Lo que se ve mientras una vista del panel resuelve sus datos en el servidor.
// Repite la forma de un encabezado y dos bloques de contenido, asi el salto al contenido real es minimo.
// Las vistas con forma propia (Vehiculos, por ejemplo) tienen su loading.tsx al lado.
export default function DashboardLoading() {
  return (
    <div role="status" aria-label="Cargando">
      <div className="gf-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "min(360px, 100%)" }}>
          <Skeleton w={120} h={12} />
          <Skeleton w="80%" h={34} r={12} />
        </div>
        <Skeleton w={150} h={44} r={999} />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="gf-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Skeleton w="45%" h={16} />
            <Skeleton w="90%" />
            <Skeleton w="75%" />
            <Skeleton w="60%" />
          </div>
        ))}
      </div>
    </div>
  );
}

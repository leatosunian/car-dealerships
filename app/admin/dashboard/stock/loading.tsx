import { Skeleton, TableSkeleton } from "@/components/admin/grafito/ui";

// Mientras el servidor trae los vehiculos se muestra el encabezado, los filtros y la tabla
// en version fantasma, con la miniatura de la foto en la primera columna como la tabla real.
export default function StockLoading() {
  return (
    <div role="status" aria-label="Cargando vehículos">
      <div className="gf-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Skeleton w={90} h={12} />
          <Skeleton w={240} h={36} r={12} />
        </div>
        <Skeleton w={170} h={44} r={999} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <Skeleton w={440} h={44} r={999} style={{ maxWidth: "100%" }} />
        <Skeleton w={280} h={44} r={999} style={{ maxWidth: "100%" }} />
      </div>
      <TableSkeleton rows={8} cols={8} thumb />
    </div>
  );
}

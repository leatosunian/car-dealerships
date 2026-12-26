"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import { AnimatePresence, motion } from "framer-motion";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { ICar } from "@/app/models/car";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { CAR_STATUS, Empty, SearchInput, Segmented } from "@/components/admin/grafito/ui";
import { FUELS, GEARBOXES, labelOf, typeLabel } from "@/lib/vehicle/options";


type Filter = "all" | "AVAILABLE" | "RESERVED" | "SOLD" | "hidden";

const PER_PAGE = 15;
// A partir de cuantos dias en el salon un auto se marca en rojo en la columna Dias.
const STALE_DAYS = 90;

// Listado de vehiculos del panel. Recibe la lista que trae la pagina del servidor y filtra
// todo en el cliente: por estado con el control de arriba y por nombre con el buscador.
// Eliminar sigue pegandole a DELETE /api/cars/[uuid] como antes.
const CarList = ({ cars }: { cars: ICar[] }) => {
  const router = useRouter();
  const { toast } = useToast();
  const [list, setList] = useState<ICar[]>(Array.isArray(cars) ? cars : []);
  const [filter, setFilter] = useState<Filter>("all");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<ICar | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (Array.isArray(cars)) setList(cars);
  }, [cars]);

  // Cuantos hay en cada estado, para los numeros del control segmentado.
  // Ocultos cuenta los que tienen show en false, sin importar el estado.
  const counts = useMemo(
    () => ({
      all: list.length,
      AVAILABLE: list.filter((c) => c.status === "AVAILABLE").length,
      RESERVED: list.filter((c) => c.status === "RESERVED").length,
      SOLD: list.filter((c) => c.status === "SOLD").length,
      hidden: list.filter((c) => !c.show).length,
    }),
    [list]
  );

  const filtered = useMemo(() => {
    const t = term.trim().toLowerCase();
    return list.filter((c) => {
      if (filter === "hidden" ? c.show : filter !== "all" && c.status !== filter) return false;
      return !t || c.name.toLowerCase().includes(t) || (c.modelName || "").toLowerCase().includes(t);
    });
  }, [list, filter, term]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  // Si al filtrar quedan menos paginas que la actual, se vuelve a la ultima que existe.
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  useEffect(() => setPage(1), [filter, term]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/cars/" + toDelete.uuid, { method: "DELETE" }).then((r) => r.json());
      if (res.msg === "CAR_DELETED") {
        // Se saca de la lista local primero, asi la fila se va con su animacion de salida
        // sin esperar a que el servidor vuelva a mandar todo.
        setList((prev) => prev.filter((c) => c.uuid !== toDelete.uuid));
        toast({ description: `${toDelete.name} se eliminó del stock.` });
        router.refresh();
      } else {
        toast({ description: "No se pudo eliminar el vehículo.", variant: "destructive" });
      }
    } catch {
      toast({ description: "No se pudo eliminar el vehículo.", variant: "destructive" });
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  if (list.length === 0) {
    return (
      <Empty
        title="Todavía no hay vehículos en el stock"
        text="Cargá el primero y va a aparecer en el sitio apenas lo marques visible."
        action={
          <Link href="/admin/dashboard/stock/add" className="gf-btn dark">
            <Plus size={16} aria-hidden="true" /> Cargar vehículo
          </Link>
        }
      />
    );
  }

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <Segmented<Filter>
          id="stock"
          label="Filtrar por estado"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: `Todos ${counts.all}` },
            { value: "AVAILABLE", label: `Disponibles ${counts.AVAILABLE}` },
            { value: "RESERVED", label: `Reservados ${counts.RESERVED}` },
            { value: "SOLD", label: `Vendidos ${counts.SOLD}` },
            { value: "hidden", label: `Ocultos ${counts.hidden}` },
          ]}
        />
        <SearchInput value={term} onChange={setTerm} placeholder="Marca o modelo" label="Buscar vehículo" />
      </div>

      {filtered.length === 0 ? (
        <Empty title="No hay vehículos con ese filtro" text="Probá con otro estado o borrá la búsqueda." />
      ) : (
        <div className="gf-table-wrap">
          <table className="gf-table">
            <thead>
              <tr>
                <th>Vehículo</th>
                <th>Año</th>
                <th>Kilómetros</th>
                <th>Motor · caja</th>
                <th style={{ textAlign: "right" }}>Precio</th>
                <th>Estado</th>
                <th>En la web</th>
                <th>Días</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            {/* La key cambia con el filtro y la pagina, asi las filas vuelven a entrar escalonadas
                cada vez que cambia lo que se muestra. */}
            <tbody key={`${filter}-${current}-${term}`}>
              <AnimatePresence initial={true}>
                {visible.map((c, i) => {
                  const st = CAR_STATUS[c.status] || CAR_STATUS.AVAILABLE;
                  const days = c.createdAt ? dayjs().diff(dayjs(c.createdAt), "day") : null;
                  return (
                    <motion.tr
                      key={c.uuid}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.35, delay: Math.min(i, 12) * 0.03, ease: [0.2, 0.7, 0.2, 1] } }}
                      exit={{ opacity: 0, x: -16, transition: { duration: 0.25 } }}
                    >
                      <td>
                        <Link href={`/admin/dashboard/stock/${c.uuid}`} style={{ display: "flex", alignItems: "center", gap: 14, textDecoration: "none", color: "var(--ink)" }}>
                          {c.imagePath ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={c.imagePath} alt="" className="gf-thumb" loading="lazy" />
                          ) : (
                            <span className="gf-thumb empty">SIN FOTO</span>
                          )}
                          <span style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
                            <span style={{ fontWeight: 500 }}>{c.name}</span>
                            <span className="mut" style={{ fontSize: 12 }}>
                              {/* Se saltean los vacios: un auto sin tipo mostraba " · Nafta" con el punto colgando. */}
                              {[typeLabel(c.type), labelOf(FUELS, c.gas)].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                        </Link>
                      </td>
                      <td className="num">{c.year}</td>
                      <td className="num">{Number(c.kilometers || 0).toLocaleString("es-AR")}</td>
                      <td style={{ color: "#3a3a38" }}>
                        {/* En la tabla no entra "Automática" al lado del motor, por eso se acorta a "Aut." */}
                        {c.motor} · {labelOf(GEARBOXES, c.gearbox).replace("Automática", "Aut.")}
                      </td>
                      <td className="num" style={{ textAlign: "right", fontWeight: 600, whiteSpace: "nowrap" }}>
                        <span style={{ fontSize: 11, color: "var(--muted)", fontWeight: 500, marginRight: 4 }}>{c.currency}</span>
                        {Number(c.price || 0).toLocaleString("es-AR")}
                      </td>
                      <td>
                        <span className="gf-pill" style={st.style}>{st.label}</span>
                      </td>
                      <td>
                        <span className="gf-pill" style={c.show ? { background: "var(--ink)", color: "var(--mist)" } : { background: "var(--line)", color: "var(--muted)" }}>
                          {c.show ? "Publicado" : "Oculto"}
                        </span>
                      </td>
                      <td
                        className="num"
                        style={days !== null && days > STALE_DAYS && c.status !== "SOLD" ? { color: "var(--bad)", fontWeight: 600 } : { color: "#3a3a38" }}
                      >
                        {days ?? "-"}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <Link href={`/admin/dashboard/stock/${c.uuid}`} className="gf-icon-btn" aria-label={`Editar ${c.name}`}>
                          <Pencil size={16} />
                        </Link>
                        <button type="button" className="gf-icon-btn" aria-label={`Eliminar ${c.name}`} onClick={() => setToDelete(c)}>
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "var(--muted)", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
        <span>
          Mostrando {visible.length} de {filtered.length}. Días marca en rojo lo que lleva más de {STALE_DAYS} en el salón.
        </span>
        {pages > 1 && (
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button type="button" className="gf-btn sm" disabled={current === 1} onClick={() => setPage(current - 1)}>
              Anterior
            </button>
            <span className="num" style={{ padding: "0 6px" }}>
              {current} / {pages}
            </span>
            <button type="button" className="gf-btn sm" disabled={current === pages} onClick={() => setPage(current + 1)}>
              Siguiente
            </button>
          </div>
        )}
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && !deleting && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar vehículo</AlertDialogTitle>
            <AlertDialogDescription>
              Se borra {toDelete?.name} del stock y deja de verse en el sitio. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                // Se frena el cierre automatico del dialog para que quede abierto con el
                // spinner hasta que responda la API.
                e.preventDefault();
                confirmDelete();
              }}
              disabled={deleting}
              style={{ background: "var(--bad)" }}
            >
              {deleting ? <span className="loaderSmall" style={{ borderTopColor: "#fff" }} /> : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default CarList;

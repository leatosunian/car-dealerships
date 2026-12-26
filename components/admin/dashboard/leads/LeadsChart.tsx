"use client";

import { readJson } from "@/lib/read-json";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { motion } from "framer-motion";
import { ILead } from "@/app/models/lead";
import { useToast } from "@/hooks/use-toast";
import {
  BoardSkeleton,
  Empty,
  LEAD_STAGES,
  LeadStageKey,
  LeadStatusPill,
  SearchInput,
  Segmented,
  TableSkeleton,
  leadStage,
} from "@/components/admin/grafito/ui";

type View = "board" | "list";

// Cuantos leads se traen de una. El tablero necesita ver todos a la vez para agrupar por etapa,
// y con 500 sobra para una concesionaria; si algun dia se pasa, la lista avisa abajo.
const LIMIT = 500;
const PER_PAGE = 20;

// Dias desde el ultimo movimiento del lead. Se usa updatedAt porque cualquier cambio
// (estado, nota, tarea) lo actualiza. Por ejemplo un lead tocado el lunes, visto el jueves, da 3.
function idleDays(lead: ILead) {
  return lead.updatedAt ? dayjs().diff(dayjs(lead.updatedAt), "day") : 0;
}

// El back guarda "No especificado." cuando el campo vino vacio, y en pendingTask deja
// "Crear tarea" o "-" cuando el lead no tiene ninguna. En pantalla eso es ruido (y "Crear tarea"
// parece una tarea de verdad), asi que se trata igual que vacio.
function clean(v?: string) {
  return v && v !== "No especificado." && v !== "-" && v !== "Crear tarea" ? v : "";
}

// Pantalla de Leads: tablero por etapa (se arrastra una tarjeta para cambiarle el estado)
// o lista. La busqueda va contra la API con una demora de 300ms para no pedir en cada tecla.
const LeadsChart = () => {
  const { toast } = useToast();
  const [view, setView] = useState<View>("board");
  const [leads, setLeads] = useState<ILead[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<LeadStageKey | null>(null);

  // Demora de la busqueda: query recien cambia 300ms despues de la ultima tecla.
  useEffect(() => {
    const t = setTimeout(() => setQuery(term.trim()), 300);
    return () => clearTimeout(t);
  }, [term]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const params = new URLSearchParams({ page: "1", limit: String(LIMIT), searchTerm: query, sortDirection: "desc" });
    fetch(`/api/leads?${params}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setLeads(Array.isArray(d.leads) ? d.leads : []);
        setTotal(d.total || 0);
      })
      .catch(() => alive && toast({ description: "No se pudieron cargar los leads.", variant: "destructive" }))
      .finally(() => alive && setLoading(false));
    setPage(1);
    return () => {
      alive = false;
    };
  }, [query, toast]);

  const columns = useMemo(() => {
    const by: Record<LeadStageKey, ILead[]> = { Pendiente: [], Gestionando: [], Negociando: [], Vendido: [], Perdido: [] };
    leads.forEach((l) => by[leadStage(l.status)].push(l));
    return by;
  }, [leads]);

  // Cambio de estado al soltar una tarjeta. Primero se mueve en pantalla (asi se siente
  // inmediato) y despues se guarda. Si la API falla, la tarjeta vuelve a su columna.
  // Se usa /api/leads/status/[id] y no /api/leads/[id] porque este ultimo, si no le llega
  // interestedInName, lo pisa con "No especificado." y se perderia el vehiculo de interes.
  async function moveLead(id: string, to: LeadStageKey) {
    const lead = leads.find((l) => String(l._id) === id);
    if (!lead || leadStage(lead.status) === to) return;
    const prev = lead.status;
    setLeads((ls) => ls.map((l) => (String(l._id) === id ? ({ ...l, status: to, updatedAt: new Date().toISOString() } as ILead) : l)));
    try {
      await fetch(`/api/leads/status/${id}`, { method: "PUT", body: JSON.stringify({ status: to }) }).then(readJson);
      const label = LEAD_STAGES.find((s) => s.key === to)!.label;
      toast({ description: `${lead.name} ${lead.surname} pasó a ${label}.` });
    } catch {
      setLeads((ls) => ls.map((l) => (String(l._id) === id ? ({ ...l, status: prev } as ILead) : l)));
      toast({ description: "No se pudo cambiar el estado.", variant: "destructive" });
    }
  }

  const pages = Math.max(1, Math.ceil(leads.length / PER_PAGE));
  const visible = leads.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
        <Segmented<View>
          id="leads-view"
          label="Vista"
          value={view}
          onChange={setView}
          options={[
            { value: "board", label: "Tablero" },
            { value: "list", label: "Lista" },
          ]}
        />
        <SearchInput value={term} onChange={setTerm} placeholder="Nombre o vehículo" label="Buscar lead" />
      </div>

      {loading && leads.length === 0 && (view === "board" ? <BoardSkeleton cols={4} /> : <TableSkeleton rows={8} cols={6} />)}

      {!loading && leads.length === 0 && (
        <Empty
          title={query ? "No hay leads con esa búsqueda" : "Todavía no hay leads"}
          text={query ? "Probá con otro nombre o vehículo." : "Creá el primero para empezar a seguir al cliente."}
          action={
            !query && (
              <Link href="/admin/dashboard/leads/create" className="gf-btn dark">
                Nuevo lead
              </Link>
            )
          }
        />
      )}

      {leads.length > 0 && view === "board" && (
        <>
          <p className="mut" style={{ margin: "0 0 12px", fontSize: 13 }}>
            Arrastrá una tarjeta a otra columna para cambiarle el estado. En el celular se cambia desde la ficha.
          </p>
          {/* Mientras se vuelve a buscar, el tablero queda medio transparente en vez de
              desaparecer, asi no salta todo a un skeleton por cada letra. */}
          <div className="gf-board" style={{ opacity: loading ? 0.55 : 1, transition: "opacity .2s" }}>
            {LEAD_STAGES.map((s, ci) => (
              <motion.section
                key={s.key}
                aria-label={s.label}
                className={`gf-col${overCol === s.key ? " is-over" : ""}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: ci * 0.05, ease: [0.2, 0.7, 0.2, 1] }}
                // Vendido y Perdido son columnas de cierre: mas angostas para que el foco quede en las abiertas.
                style={s.key === "Vendido" || s.key === "Perdido" ? { flex: "0 1 220px", minWidth: 220 } : undefined}
                onDragOver={(e: React.DragEvent) => {
                  if (!dragId) return;
                  // preventDefault es lo que le dice al navegador que aca se puede soltar.
                  e.preventDefault();
                  if (overCol !== s.key) setOverCol(s.key);
                }}
                onDragLeave={(e: React.DragEvent) => {
                  // dragleave tambien salta al pasar por arriba de una tarjeta hija.
                  // Solo se apaga la marca si el puntero salio de verdad de la columna.
                  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) setOverCol(null);
                }}
                onDrop={(e: React.DragEvent) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData("text/lead-id");
                  setOverCol(null);
                  setDragId(null);
                  if (id) moveLead(id, s.key);
                }}
              >
                <div className="gf-col-h">
                  <span className="gf-dot" style={{ background: s.dot }} />
                  {s.label}
                  <span className="n">{columns[s.key].length}</span>
                </div>
                {columns[s.key].map((l) => {
                  const id = String(l._id);
                  const want = clean(l.interestedInName);
                  const gives = clean(l.leadVehicleName);
                  const task = clean(l.pendingTask);
                  const idle = idleDays(l);
                  const closed = s.key === "Vendido" || s.key === "Perdido";
                  return (
                    // layout hace que, al mover una tarjeta, las demas se reacomoden deslizando
                    // en vez de saltar. El drag nativo va en el Link de adentro porque framer-motion
                    // usa onDragStart para sus propios gestos y chocaria con el del navegador.
                    <motion.div key={id} layout="position" transition={{ type: "spring", stiffness: 500, damping: 40 }}>
                      <Link
                        href={`/admin/dashboard/leads/${id}`}
                        className={`gf-lc${dragId === id ? " is-dragging" : ""}`}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/lead-id", id);
                          e.dataTransfer.effectAllowed = "move";
                          setDragId(id);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOverCol(null);
                        }}
                        style={closed ? { background: "var(--panel)", padding: 12 } : undefined}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                          <strong style={{ fontSize: closed ? 14 : 15, fontWeight: 600 }}>
                            {l.name} {l.surname}
                          </strong>
                          {!closed && clean(l.contactType) && <span className="tag">{l.contactType}</span>}
                        </div>
                        {want && <div className="meta" style={{ marginTop: 6 }}>Busca: {want}</div>}
                        {!closed && gives && <div className="meta">Entrega: {gives}</div>}
                        {closed ? (
                          <div className="meta num">{dayjs(l.updatedAt).format("DD/MM")}</div>
                        ) : (
                          <div className="task">
                            <span style={{ flex: 1, color: task ? "#3a3a38" : "var(--warn)", fontWeight: task ? 400 : 500 }}>
                              {task || "Sin tarea asignada"}
                            </span>
                            {/* Mas de 4 dias sin tocar el lead se marca en rojo, es el umbral que
                                se definio en la maqueta para que no se enfrie el cliente. */}
                            <span className="num" style={{ color: idle > 4 ? "var(--bad)" : "var(--muted)", fontWeight: idle > 4 ? 600 : 400 }}>
                              {idle === 0 ? "hoy" : `${idle} d`}
                            </span>
                          </div>
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.section>
            ))}
          </div>
        </>
      )}

      {leads.length > 0 && view === "list" && (
        <>
          <div className="gf-table-wrap" style={{ opacity: loading ? 0.55 : 1, transition: "opacity .2s" }}>
            <table className="gf-table">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Estado</th>
                  <th>Le interesa</th>
                  <th>Entrega</th>
                  <th>Próxima tarea</th>
                  <th>Último movimiento</th>
                </tr>
              </thead>
              <tbody key={`${page}-${query}`}>
                {visible.map((l, i) => (
                  <tr key={String(l._id)} className="gf-rise" style={{ ["--i" as any]: i }}>
                    <td>
                      <Link href={`/admin/dashboard/leads/${l._id}`} style={{ fontWeight: 600, color: "var(--ink)", textDecoration: "none" }}>
                        {l.name} {l.surname}
                      </Link>
                      <div className="mut" style={{ fontSize: 12 }}>{clean(l.contactType) || "Sin origen"}</div>
                    </td>
                    <td>
                      <LeadStatusPill status={l.status} />
                    </td>
                    <td>{clean(l.interestedInName) || <span className="mut">Sin especificar</span>}</td>
                    <td style={{ color: "#3a3a38" }}>{clean(l.leadVehicleName) || "-"}</td>
                    <td style={{ color: clean(l.pendingTask) ? "var(--ink)" : "var(--warn)" }}>{clean(l.pendingTask) || "Sin tarea"}</td>
                    <td className="num" style={{ color: idleDays(l) > 4 ? "var(--bad)" : "#3a3a38" }}>
                      {dayjs(l.updatedAt).format("DD/MM/YYYY")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "var(--muted)", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
            <span>
              {leads.length} leads{total > leads.length ? ` (se muestran los ${LIMIT} más recientes de ${total})` : ""}
            </span>
            {pages > 1 && (
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <button type="button" className="gf-btn sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
                  Anterior
                </button>
                <span className="num" style={{ padding: "0 6px" }}>
                  {page} / {pages}
                </span>
                <button type="button" className="gf-btn sm" disabled={page === pages} onClick={() => setPage(page + 1)}>
                  Siguiente
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
};

export default LeadsChart;

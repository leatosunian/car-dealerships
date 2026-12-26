"use client";

import React from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { Search } from "lucide-react";

// Piezas chicas del panel Grafito que se repiten en todas las vistas.
// Los estilos estan en app/admin/grafito.css, aca solo va el armado.

type Crumb = { label: string; href?: string };

// Encabezado de cada vista: una linea chica arriba (o la ruta de migas), el titulo grande,
// un contador opcional en gris al lado y los botones a la derecha.
// Por ejemplo en Vehiculos queda "Inventario" arriba, "Vehiculos 38" y el boton Cargar vehiculo.
export function PageHeader({
  eyebrow,
  crumbs,
  title,
  count,
  actions,
}: {
  eyebrow?: string;
  crumbs?: Crumb[];
  title: React.ReactNode;
  count?: number | string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="gf-head">
      <div style={{ minWidth: 0 }}>
        {crumbs && crumbs.length > 0 ? (
          <nav aria-label="Ruta" className="gf-eyebrow">
            {crumbs.map((c, i) => (
              <React.Fragment key={i}>
                {i > 0 && " / "}
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}
              </React.Fragment>
            ))}
          </nav>
        ) : (
          eyebrow && <p className="gf-eyebrow">{eyebrow}</p>
        )}
        <h1 className="gf-title">
          {title}
          {count !== undefined && <span className="ct"> {count}</span>}
        </h1>
      </div>
      {actions && <div className="gf-actions">{actions}</div>}
    </header>
  );
}

// Bloque gris con brillo para mostrar mientras carga un componente.
// w y h aceptan cualquier medida de CSS, por ejemplo w="60%" h={14} da una linea de texto.
export function Skeleton({
  w = "100%",
  h = 14,
  r,
  style,
}: {
  w?: number | string;
  h?: number | string;
  r?: number;
  style?: React.CSSProperties;
}) {
  return <span aria-hidden="true" className="gf-skel" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}

// Tabla fantasma con la misma grilla que las tablas reales. Se usa en el loading de
// Vehiculos y mientras Leads trae la lista, asi cuando llegan los datos nada salta de lugar.
export function TableSkeleton({ rows = 8, cols = 6, thumb = false }: { rows?: number; cols?: number; thumb?: boolean }) {
  return (
    <div className="gf-table-wrap" role="status" aria-label="Cargando">
      <table className="gf-table">
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}>
                  {c === 0 && thumb ? (
                    <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                      <Skeleton w={76} h={52} r={10} />
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
                        <Skeleton w="70%" />
                        <Skeleton w="40%" h={10} />
                      </div>
                    </div>
                  ) : (
                    // El ancho varia un poco por fila y columna para que no parezca una grilla de ladrillos.
                    <Skeleton w={`${50 + ((r * 7 + c * 13) % 40)}%`} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Formulario fantasma: un encabezado y tarjetas con pares de campos. Lo usan los loading
// de las pantallas de alta y edicion (vehiculo, lead, presupuesto).
export function FormSkeleton({ cards = 2 }: { cards?: number }) {
  return (
    <div role="status" aria-label="Cargando">
      <div className="gf-head">
        <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "min(360px, 100%)" }}>
          <Skeleton w={140} h={12} />
          <Skeleton w="85%" h={34} r={12} />
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="gf-card" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            {Array.from({ length: 6 }).map((_, j) => (
              <div key={j} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Skeleton w="40%" h={11} />
                <Skeleton h={44} r={12} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Version sin encabezado del formulario fantasma, para cuando el componente hijo carga
// sus datos y el encabezado de la pagina ya esta en pantalla. Reemplaza al spinner que
// tenian adentro la ficha del lead, los formularios de vehiculo, el presupuesto y las tablas
// de cotizaciones, empleados y sucursales. Aparece con un fundido corto de 0.2s.
export function SectionSkeleton({ cards = 2 }: { cards?: number }) {
  return (
    <motion.div
      role="status"
      aria-label="Cargando"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      style={{ display: "flex", flexDirection: "column", gap: 20 }}
    >
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="gf-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <Skeleton w={180} h={18} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            {Array.from({ length: i === 0 ? 6 : 4 }).map((_, j) => (
              <div key={j} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Skeleton w="40%" h={11} />
                <Skeleton h={44} r={12} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </motion.div>
  );
}

// Columnas fantasma del tablero de leads.
export function BoardSkeleton({ cols = 4 }: { cols?: number }) {
  return (
    <div className="gf-board" role="status" aria-label="Cargando">
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className="gf-col">
          <Skeleton w="50%" h={16} />
          {Array.from({ length: 3 - (i % 2) }).map((_, j) => (
            <div key={j} className="gf-lc" style={{ cursor: "default", display: "flex", flexDirection: "column", gap: 8 }}>
              <Skeleton w="65%" h={15} />
              <Skeleton w="85%" h={11} />
              <Skeleton w="45%" h={11} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

// Control segmentado (Todos / Disponibles / Reservados...). La pastilla blanca se desliza
// a la opcion elegida con layoutId. id tiene que ser distinto por cada control de la pantalla,
// si dos comparten id framer-motion mezcla las pastillas entre ellos.
export function Segmented<T extends string>({
  id,
  value,
  options,
  onChange,
  label,
}: {
  id: string;
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="gf-seg" role="group" aria-label={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)}>
            {on && (
              <motion.span
                layoutId={`seg-${id}`}
                className="gf-seg-pill"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <label className="gf-search">
      <span className="sr-only">{label}</span>
      <Search size={16} aria-hidden="true" />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <motion.div
      className="gf-empty"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </motion.div>
  );
}

// Estados de lead tal como los guarda el back. Ojo que hay dos para la misma etapa:
// "Gestionando" lo pone el select de la ficha y "En gestion" (con tilde) lo pone la API
// de tareas cuando se crea la primera tarea. En la UI los dos se muestran como En gestion.
export const LEAD_STAGES = [
  { key: "Pendiente", label: "Pendiente", dot: "#c89b4a", pill: { background: "var(--warn-bg)", color: "var(--warn)" } },
  { key: "Gestionando", label: "En gestión", dot: "#6f8fbf", pill: { background: "var(--info-bg)", color: "var(--info)" } },
  { key: "Negociando", label: "Negociando", dot: "#161616", pill: { background: "#161616", color: "#ecebe8" } },
  { key: "Vendido", label: "Vendido", dot: "#2f6b3a", pill: { background: "var(--ok-bg)", color: "var(--ok)" } },
  { key: "Perdido", label: "Perdido", dot: "#a6a6a0", pill: { background: "var(--line)", color: "var(--muted)" } },
] as const;

export type LeadStageKey = (typeof LEAD_STAGES)[number]["key"];

// Lleva cualquier estado que venga del back a una de las 5 etapas.
// Por ejemplo "En gestión" da "Gestionando" y un estado desconocido cae en Pendiente.
export function leadStage(status?: string): LeadStageKey {
  if (status === "En gestión" || status === "Gestionando") return "Gestionando";
  if (status === "Negociando" || status === "Vendido" || status === "Perdido") return status;
  if (status === "Venta concretada") return "Vendido";
  return "Pendiente";
}

export function LeadStatusPill({ status }: { status?: string }) {
  const s = LEAD_STAGES.find((x) => x.key === leadStage(status))!;
  return (
    <span className="gf-pill" style={s.pill}>
      {s.label}
    </span>
  );
}

// Estados de vehiculo del modelo car.ts y como se ven en el panel.
export const CAR_STATUS: Record<string, { label: string; style: React.CSSProperties }> = {
  AVAILABLE: { label: "Disponible", style: { background: "var(--ok-bg)", color: "var(--ok)" } },
  RESERVED: { label: "Reservado", style: { background: "var(--warn-bg)", color: "var(--warn)" } },
  SOLD: { label: "Vendido", style: { background: "var(--line)", color: "#3a3a38" } },
  OPORTUNIDAD: { label: "Oportunidad", style: { background: "var(--info-bg)", color: "var(--info)" } },
};

// Variantes para animar listas con framer-motion: el padre escalona y cada hijo sube un poco.
// Se usan en las tarjetas del inicio, las columnas del tablero y las tarjetas de empleados.
export const listParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.045 } },
};
export const listItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.2, 0.7, 0.2, 1] } },
};

// Iniciales para los avatares. "Sofía Medina" da "SM", y si viene un solo nombre usa las
// dos primeras letras, asi el circulo nunca queda con una letra sola.
export function initials(name?: string, surname?: string) {
  const a = (name || "").trim();
  const b = (surname || "").trim();
  if (a && b) return (a[0] + b[0]).toUpperCase();
  return a.slice(0, 2).toUpperCase() || "?";
}

import type { ReactNode } from "react";
import type { PublicCar } from "@/lib/car-format";
import { CheckIcon } from "./icons";

// Insignias del sitio publico. Los estilos viven en ribera.css, bajo las clases bdg y sbdg.
// Hay dos familias:
// Badge: las pastillas de datos sueltos del auto (año, km, combustible, caja) en las cards.
// StatusBadge: el estado del auto (disponible, usado, 0 km, oportunidad, reservado), con icono.
//   Arriba de la foto va como pestaña pegada a la esquina, en vidrio oscuro con blur, y en el
//   panel de la ficha del auto va como pastilla comun, porque ahi no hay esquina a la que pegarse.

// tone: dark arriba de una superficie oscura (la tarjeta de vidrio de la home) y light arriba de una
// clara (la card blanca del listado). size: md normal y sm para los datos del auto.
export type BadgeTone = "dark" | "light";
export type BadgeSize = "sm" | "md";

type BadgeProps = {
  tone?: BadgeTone;
  size?: BadgeSize;
  className?: string;
  children: ReactNode;
};

export function Badge({ tone = "dark", size = "md", className = "", children }: BadgeProps) {
  return <span className={`bdg ${className}`} data-tone={tone} data-size={size}>{children}</span>;
}

// Los estados posibles. "disp" solo aparece en la ficha, donde la disponibilidad se muestra aparte
// de la condicion; en las cards entra una sola insignia y ahi se muestra la condicion.
export type StatusKind = "disp" | "usado" | "0km" | "oport" | "reservado";

// Iconos de cada estado. Van a 12px para que entren en la pestaña de 30px sin agrandarla.
const Sparkle = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z" /></svg>
);
const Bolt = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg>
);
const Clock = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);

const STATUS: Record<StatusKind, { label: string; icon: ReactNode }> = {
  disp: { label: "Disponible", icon: <CheckIcon size={12} /> },
  usado: { label: "Usado", icon: <CheckIcon size={12} /> },
  "0km": { label: "0 km", icon: <Sparkle /> },
  oport: { label: "Oportunidad", icon: <Bolt /> },
  reservado: { label: "Reservado", icon: <Clock /> },
};

// kind: el estado a mostrar. corner: true para la pestaña de arriba de la foto, que hay que poner
// pegada a la esquina de arriba a la izquierda (left-0 top-0) y como hija directa del marco de la
// foto, porque toma de ahi el redondeado de su esquina. Sin corner sale la pastilla del panel de la ficha.
export function StatusBadge({ kind, corner, className = "" }: { kind: StatusKind; corner?: boolean; className?: string }) {
  const s = STATUS[kind];
  return (
    <span className={`sbdg ${className}`} data-k={kind} data-shape={corner ? "tab" : "pill"}>
      {s.icon}
      {s.label}
    </span>
  );
}

// El estado que va arriba de la foto en las cards (home, similares y listado de stock).
// Como entra uno solo, gana lo mas importante: primero si esta reservado, despues si es oportunidad,
// y si no hay nada de eso se muestra la condicion. Por ejemplo un usado disponible da "usado", uno
// marcado como OPORTUNIDAD da "oport", y uno reservado da "reservado" aunque tambien sea oportunidad,
// porque ya no se puede comprar.
export function carPhotoStatus(car: PublicCar): StatusKind {
  if (car.status === "RESERVED") return "reservado";
  if (car.status === "OPORTUNIDAD") return "oport";
  return car.cond === "0 km" ? "0km" : "usado";
}

// Los estados del panel de la ficha del auto (/vehicles/[uuid]). Ahi hay lugar, asi que se muestran
// separados: disponibilidad, condicion y, si corresponde, la oportunidad al final.
// Por ejemplo un 0 km en oferta da "disp", "0km" y "oport".
export function carDetailStatuses(car: PublicCar): StatusKind[] {
  const list: StatusKind[] = [car.status === "RESERVED" ? "reservado" : "disp", car.cond === "0 km" ? "0km" : "usado"];
  if (car.status === "OPORTUNIDAD") list.push("oport");
  return list;
}

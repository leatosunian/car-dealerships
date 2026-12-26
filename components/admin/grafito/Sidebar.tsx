"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { site } from "@/lib/site";
import { Mark } from "@/components/site/icons";
import { initials } from "./ui";

type Counts = { leads?: number; questions?: number; cars?: number };

// Trae los numeritos que van al lado de cada item del menu. Son tres pedidos chicos que
// salen en paralelo apenas se monta el panel. Si alguno falla el item queda sin numero,
// no rompe nada. Para Leads se pide limit=1 porque solo interesa el total que manda la API.
// section es el tramo de la ruta despues de /admin/dashboard, por ejemplo "stock" o "leads".
function useCounts(section: string) {
  const [counts, setCounts] = useState<Counts>({});
  useEffect(() => {
    let alive = true;
    const get = (url: string) => fetch(url, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    Promise.all([get("/api/leads?limit=1"), get("/api/leads/page"), get("/api/cars")]).then(([l, q, c]) => {
      if (!alive) return;
      setCounts({
        leads: typeof l?.total === "number" ? l.total : undefined,
        questions: Array.isArray(q?.questions) ? q.questions.length : undefined,
        cars: Array.isArray(c) ? c.length : undefined,
      });
    });
    return () => {
      alive = false;
    };
    // Se vuelve a pedir cuando cambia de seccion, asi si cargaste un vehiculo el numero
    // de Vehiculos se actualiza al volver al listado sin recargar la pagina.
  }, [section]);
  return counts;
}

type Item = { href: string; label: string; count?: number; isNew?: boolean; exact?: boolean };

// Decide si un item esta activo. Inicio solo se marca en /admin/dashboard exacto,
// si no quedaria prendido en todas las pantallas porque todas empiezan con esa ruta.
// Cargar vehiculo tambien es exacto para que no se prenda junto con Vehiculos.
function isActive(pathname: string, item: Item) {
  if (item.exact) return pathname === item.href;
  if (item.href === "/admin/dashboard/stock") {
    return pathname.startsWith(item.href) && !pathname.startsWith("/admin/dashboard/stock/add");
  }
  return pathname.startsWith(item.href);
}

// Contenido del rail. Se usa igual en escritorio (fijo a la izquierda) y en celular
// (adentro del cajon). layoutGroup separa las pastillas de los dos, si no framer-motion
// intentaria animar la pastilla de un menu al otro cuando se abre el cajon.
function RailContent({ layoutGroup, onNavigate }: { layoutGroup: string; onNavigate?: () => void }) {
  const pathname = usePathname() || "";
  const { data: session }: any = useSession();
  // "/admin/dashboard/stock/123".split("/") da ["", "admin", "dashboard", "stock", "123"],
  // por eso la seccion esta en la posicion 3.
  const counts = useCounts(pathname.split("/")[3] || "");
  const isAdmin = session?.user?.role === "ADMIN";
  const user = session?.user;

  const groups: { title: string; items: Item[] }[] = [
    {
      title: "Operación",
      items: [
        { href: "/admin/dashboard", label: "Inicio", exact: true },
        { href: "/admin/dashboard/leads", label: "Leads", count: counts.leads },
        { href: "/admin/dashboard/questions", label: "Cotizaciones web", count: counts.questions, isNew: true },
      ],
    },
    {
      title: "Inventario",
      items: [
        { href: "/admin/dashboard/stock", label: "Vehículos", count: counts.cars },
        { href: "/admin/dashboard/stock/add", label: "Cargar vehículo", exact: true },
      ],
    },
  ];
  // Empleados y sucursales son solo para administradores, igual que en el menu viejo.
  if (isAdmin) {
    groups.push({
      title: "Administración",
      items: [
        { href: "/admin/dashboard/employees", label: "Empleados" },
        { href: "/admin/dashboard/branches", label: "Sucursales" },
      ],
    });
  }

  return (
    <>
      <Link href="/admin/dashboard" className="gf-brand" onClick={onNavigate}>
        <Mark size={32} radius={9} bg="var(--mist)" />
        <span style={{ fontWeight: 600, fontSize: 15 }}>{site.fullName}</span>
      </Link>
      <nav className="gf-nav" aria-label="Principal">
        {groups.map((g) => (
          <React.Fragment key={g.title}>
            <h4>{g.title}</h4>
            {g.items.map((it) => {
              const on = isActive(pathname, it);
              return (
                <Link key={it.href} href={it.href} aria-current={on ? "page" : undefined} onClick={onNavigate}>
                  {on && (
                    <motion.span
                      layoutId={`rail-pill-${layoutGroup}`}
                      className="gf-nav-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 36 }}
                    />
                  )}
                  <span>{it.label}</span>
                  {/* En Cotizaciones el numero va en verde y dice "nuevas" porque son pedidos
                      del sitio que todavia nadie tomo. Si hay 0 no se muestra nada. */}
                  {it.count !== undefined && (it.isNew ? it.count > 0 : true) && (
                    <span className={`ct${it.isNew ? " new" : ""}`}>
                      {it.isNew ? `${it.count} ${it.count === 1 ? "nueva" : "nuevas"}` : it.count}
                    </span>
                  )}
                </Link>
              );
            })}
          </React.Fragment>
        ))}
      </nav>
      <div className="gf-user">
        <span className="gf-avatar">{initials(user?.name, user?.surname)}</span>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <span style={{ fontSize: 14, color: "var(--mist)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {user ? `${user.name ?? ""} ${user.surname ?? ""}`.trim() || user.username : " "}
          </span>
          <span style={{ fontSize: 12, color: "var(--ash)" }}>{isAdmin ? "Administrador" : "Vendedor"}</span>
        </div>
        <button type="button" onClick={() => signOut({ callbackUrl: "/admin/login" })}>
          Salir
        </button>
      </div>
    </>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Si cambias de pantalla con el cajon abierto (por ejemplo con el boton atras), se cierra solo.
  useEffect(() => setOpen(false), [pathname]);

  // Con el cajon abierto se bloquea el scroll de atras, como hacia el Navbar viejo.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <aside className="gf-rail is-desktop">
        <RailContent layoutGroup="desk" />
      </aside>

      <div className="gf-topbar">
        <Link href="/admin/dashboard" className="gf-brand" style={{ padding: 0 }}>
          <Mark size={32} radius={9} bg="var(--mist)" />
          <span style={{ fontWeight: 600, fontSize: 15 }}>{site.name}</span>
        </Link>
        <button type="button" aria-label="Abrir menú" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="bd"
              className="gf-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              key="dr"
              className="gf-rail gf-drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 40 }}
              aria-label="Menú"
            >
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setOpen(false)}
                className="gf-icon-btn"
                style={{ position: "absolute", top: 18, right: 12, color: "var(--fog)" }}
              >
                <X size={18} />
              </button>
              <RailContent layoutGroup="mob" onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

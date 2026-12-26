"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import { navItems, site, waLink } from "@/lib/site";
import { ArrowIcon, CloseIcon, Mark, MenuIcon, WaIcon } from "./icons";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

// A partir de cuantos px de scroll el header de escritorio pasa a ser la barra fija. Es un poco mas
// que lo que ocupa arriba (24 de margen mas 92 de alto), asi el cambio pasa cuando ya se fue de la
// pantalla y no se ve el salto de absoluto a fijo.
const PIN_FROM = 140;
// Cuanto hay que mover la rueda en un sentido para que la barra cambie. Sin este margen, un touchpad
// que manda saltitos de 1 o 2 px para los dos lados la hacia parpadear.
const DIR_TOLERANCE = 6;

// Decide como se ve el header de escritorio segun el scroll. Lo usa solo SiteHeader.
// pinned: si esta en modo barra fija (despues de bajar PIN_FROM px).
// shown: si la barra fija esta a la vista. Bajando se esconde y subiendo vuelve, como en la
// mayoria de los sitios de autos, asi no tapa las fotos mientras se mira el stock.
// Vuelve al header normal recien en el scroll 0: ahi la barra fija y el header absoluto estan en
// el mismo lugar, entonces el cambio no se nota. Si volviera en PIN_FROM, la barra desapareceria
// de golpe mientras el usuario sigue subiendo.
function usePinnedHeader() {
  const [pinned, setPinned] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let isPinned = false;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      if (y <= 0) {
        isPinned = false;
        setPinned(false);
        setShown(false);
        lastY = y;
        return;
      }
      if (!isPinned && y > PIN_FROM) {
        // Entra escondida: el header normal ya se fue de la pantalla, asi que no hay nada que tapar.
        isPinned = true;
        setPinned(true);
        setShown(false);
      }
      const dy = y - lastY;
      if (Math.abs(dy) < DIR_TOLERANCE) return;
      if (isPinned) setShown(dy < 0);
      lastY = y;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    // Por si se entra con la pagina ya scrolleada (un F5 a mitad de pagina, o volver atras).
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return { pinned, shown, show: () => setShown(true) };
}

// Curvas de la barra fija. La de entrada es la misma salida exponencial del resto del sitio (--expo en
// motion.css): llega rapido y frena largo. La de salida es al reves, arranca lenta y acelera, porque
// algo que se va tiene que irse decidido y no quedarse frenando en el borde.
const EASE_IN = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_OUT = "cubic-bezier(0.7, 0, 0.84, 0)";
// Donde queda la barra escondida: arriba del borde por su alto mas 24px, asi tampoco asoma la sombra.
const HIDDEN_Y = "0 calc(-100% - 24px)";

// Anima la entrada y la salida de la barra fija. Lo usa solo SiteHeader, con el header de escritorio.
// Entrando, la barra baja con un poco de escala y despues caen el logo, los links y el boton uno atras
// del otro, 35 ms de diferencia cada uno. Saliendo, sube toda junta y se apaga.
// Por que con element.animate y no con clases de motion.css: los hijos ya tienen su animacion de
// entrada por data-in, y en CSS cambiarles la animacion y despues devolverla hace que la de data-in
// arranque de nuevo (el navegador la toma como nueva). Las animaciones de JS van por encima de las
// de CSS sin pisarlas, y al terminar no dejan nada puesto.
// El estado final lo deja el style de React (translate y opacity), la animacion solo hace el viaje.
function usePinAnimation(ref: RefObject<HTMLElement | null>, pinned: boolean, shown: boolean) {
  const wasShown = useRef(false);
  const running = useRef<Animation[]>([]);

  useEffect(() => {
    const el = ref.current;
    // Al pasar a fija entra escondida y sin animar; al volver arriba de todo se resetea.
    if (!el || !pinned) {
      wasShown.current = false;
      return;
    }
    if (shown === wasShown.current) return;
    wasShown.current = shown;

    // Si se cambia de sentido a mitad de camino, la animacion anterior se corta y la nueva arranca
    // desde el principio. Se cancelan solo las nuestras: getAnimations tambien traeria las de CSS.
    running.current.forEach((a) => a.cancel());

    if (shown) {
      const bar = el.animate(
        [
          { translate: HIDDEN_Y, scale: "0.94", opacity: 0 },
          { translate: "0 0", scale: "1", opacity: 1 },
        ],
        { duration: 750, easing: EASE_IN }
      );
      // El logo, cada link del menu y el boton de la derecha, en el orden en que se leen.
      const items = Array.from(el.querySelectorAll<HTMLElement>(":scope > a, :scope > nav > a"));
      // fill backwards: mientras esperan su turno quedan en el estado de arriba, escondidos.
      // Por ejemplo el tercer item arranca a los 120 + 70 ms.
      const drops = items.map((item, i) =>
        item.animate([{ opacity: 0, translate: "0 -12px" }, { opacity: 1, translate: "0 0" }], {
          duration: 600,
          delay: 120 + i * 35,
          easing: EASE_IN,
          fill: "backwards",
        })
      );
      running.current = [bar, ...drops];
    } else {
      const bar = el.animate(
        [
          { translate: "0 0", scale: "1", opacity: 1 },
          { translate: HIDDEN_Y, scale: "0.97", opacity: 0 },
        ],
        { duration: 380, easing: EASE_OUT }
      );
      running.current = [bar];
    }
  }, [ref, pinned, shown]);
}

export default function SiteHeader() {
  const pathname = usePathname() || "/";
  const bar = usePinnedHeader();
  const headerRef = useRef<HTMLElement>(null);
  usePinAnimation(headerRef, bar.pinned, bar.shown);
  // El menú queda abierto solo en la ruta donde se abrió: al navegar se cierra solo.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (fn: (o: boolean) => boolean) => setOpenOn(fn(open) ? pathname : null);

  return (
    <>
      {/* Desktop: flota sobre la hoja oscura con la que arranca cada página.
          El header vive en el layout, asi que su entrada (data-in en motion.css) se ve una sola vez,
          al cargar el sitio o al cerrarse el loader, y no en cada navegacion.
          Al bajar se va con la pagina, y al subir vuelve como barra fija oscura (ver usePinnedHeader).
          El fondo oscuro es porque abajo de la hoja del principio el fondo es claro y el texto del
          header es blanco. Las animaciones de entrada y salida estan en usePinAnimation.
          La transicion de top, alto y fondo es para el cambio entre las dos formas: al pasar a fija pasa
          escondida y no se ve, y al volver arriba de todo el fondo oscuro se apaga suave.
          El onFocus es para el que navega con Tab: si el foco cae en un link escondido, la barra baja. */}
      <header
        ref={headerRef}
        onFocus={bar.show}
        className={`${bar.pinned ? "fixed top-3 h-[76px] pr-[13px]" : "absolute top-6 h-[92px] pr-7"} inset-x-8 z-40 hidden items-center justify-between rounded-full pl-9 transition-[top,height,padding,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:flex`}
        style={
          bar.pinned
            ? {
                background: "var(--ink)",
                boxShadow: "0 18px 50px rgba(0,0,0,0.22)",
                translate: bar.shown ? "0 0" : HIDDEN_Y,
                opacity: bar.shown ? 1 : 0,
              }
            : undefined
        }
      >
        <Link href="/" aria-label={`${site.fullName}, inicio`} data-in="drop" className="flex items-center gap-3.5 [--d:200ms]" style={{ color: "var(--paper)" }}>
          <Mark />
          <span className="flex flex-col leading-[1.15]">
            <span className="text-[18px] font-semibold tracking-[-0.02em]">{site.name}</span>
            <span className="hidden text-[12.5px] xl:inline" style={{ color: "var(--fog)" }}>Automotores · desde {site.since}</span>
          </span>
        </Link>
        <nav aria-label="Principal" data-in="nav" className="flex gap-1 rounded-full p-[5px] [--d:300ms]" style={{ background: "var(--ink-3)" }}>
          {navItems.map((item) => {
            const on = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} className={`nl${on ? " on" : ""}`} aria-current={on ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        {/* Boton directo a WhatsApp, que es por donde entra casi toda la consulta. Contacto ya esta en el
            menu, asi que repetirlo aca no sumaba nada. El circulo con el icono se pone amarillo al pasar
            el mouse (hdr-cta en ribera.css). */}
        <a href={waLink()} target="_blank" rel="noopener noreferrer" data-in="drop" className="btn light go hdr-cta [--d:550ms]" style={{ height: 50, fontSize: 14.5 }}>
          Escribinos
          <span className="arrow" style={{ width: 38, height: 38 }}><WaIcon size={18} /></span>
        </a>
      </header>

      {/* Mobile: cápsula fija arriba con menú desplegable */}
      <header className="sticky top-0 z-30 px-2.5 pt-2.5 lg:hidden">
        <div data-in="drop" className="flex h-[60px] [--d:150ms] items-center justify-between rounded-full pl-2.5 pr-2" style={{ background: "var(--ink)", color: "var(--paper)", boxShadow: "0 10px 30px rgba(0,0,0,0.14)" }}>
          <Link href="/" aria-label={`${site.fullName}, inicio`} className="flex items-center gap-2.5">
            <Mark size={40} radius={14} />
            <span className="text-[16.5px] font-semibold tracking-[-0.02em]">{site.name}</span>
          </Link>
          <span className="flex items-center gap-1.5">
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center gap-2 rounded-full px-3.5 text-[13.5px]" style={{ background: "var(--ink-4)" }}>
              <span className="dot" />En línea
            </a>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
              aria-controls="menu-mobile"
              className="flex h-11 w-11 items-center justify-center rounded-full"
              style={{ background: "var(--paper)", color: "var(--ink)" }}
            >
              {open ? <CloseIcon /> : <MenuIcon />}
            </button>
          </span>
        </div>
        {open && (
          <nav id="menu-mobile" aria-label="Principal" data-in="menu" className="mt-2 flex flex-col gap-0.5 rounded-[30px] p-2.5" style={{ background: "var(--ink)", boxShadow: "0 24px 60px rgba(0,0,0,0.25)" }}>
            {[{ href: "/", label: "Inicio" }, ...navItems].map((item) => {
              const on = item.href === "/" ? pathname === "/" : isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className="flex h-14 items-center justify-between rounded-[20px] pl-[18px] pr-2 text-[18px] tracking-[-0.02em]"
                  style={on ? { background: "var(--ink-4)", color: "var(--paper)" } : { color: "var(--silver)" }}
                >
                  {item.label}
                  <span className="flex h-10 w-10 items-center justify-center" style={{ color: on ? "var(--acc)" : "var(--ash)" }}><ArrowIcon /></span>
                </Link>
              );
            })}
            <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn light mt-2" style={{ height: 56 }}>
              <WaIcon />Escribinos por WhatsApp
            </a>
          </nav>
        )}
      </header>
    </>
  );
}

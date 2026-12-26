"use client";
import { useEffect, useRef } from "react";
import { cssZoom } from "./smoothScroll";

// Motor de los efectos de scroll y mouse del sitio publico. Va montado una sola vez en
// app/(home)/layout.tsx, asi que sobrevive a las navegaciones y no hay que tocar cada pagina.
// No renderiza nada visible salvo la barrita amarilla de progreso de lectura arriba de todo.
//
// Hace cuatro cosas:
// 1. Aparicion al scrollear: a todo lo que tenga data-r le agrega la clase is-in cuando entra en
//    pantalla. Las animaciones estan en motion.css segun el valor (title, up, card, media, pop, fade).
// 2. Parallax: a los elementos con data-plx o data-drift les escribe --plx, que va de -1 (recien
//    asoma por abajo) a 1 (se esta yendo por arriba), pasando por 0 cuando esta centrado.
// 3. Luz que sigue al mouse en las cards (.lift) y en la hoja oscura de arriba (.sheet): escribe
//    --mx y --my en px, relativos a la esquina de cada una.
// 4. La barra de progreso de lectura.
//
// Las paginas nuevas (navegar, paginar el stock, cambiar un filtro) agregan nodos con data-r; un
// MutationObserver los detecta y los suma, asi que las cards que aparecen tambien entran animadas.

type FxWindow = Window & { __rbFx?: boolean; __rbFxOff?: boolean; __rbPageReady?: boolean };

export default function MotionFx() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const w = window as FxWindow;
    // Le avisa al seguro del script del layout que el JS llego bien.
    w.__rbFx = true;
    // Si el seguro ya habia saltado (la hidratacion tardo mas de 6 s), no se vuelve a esconder nada:
    // el contenido ya esta a la vista y esconderlo ahora seria un parpadeo feo.
    // Si se llega desde el admin navegando, el script del layout no corrio y la clase se pone aca.
    if (!w.__rbFxOff) html.classList.add("rb-js");

    const seen = new WeakSet<Element>();
    let plxEls: HTMLElement[] = [];
    // Hasta que la pagina no termina de hidratarse no se toca ningun elemento: el template
    // (app/(home)/template.tsx) avisa con el evento rb:page-ready. Si se tocara antes, React
    // encuentra estilos o clases que no puso el y tira el error de hidratacion.
    // Mientras tanto lo que tiene data-r sigue invisible, pero con el loader abierto no se nota
    // y sin loader la espera es de unos pocos milisegundos.
    let live = !!w.__rbPageReady;

    // Cuando entran varios elementos juntos (por ejemplo las tres cards de una fila) se ordenan
    // de arriba hacia abajo y de izquierda a derecha, y cada uno sale 90 ms despues del anterior.
    // El tope de 6 es para que en una grilla larga el ultimo no tarde medio segundo en arrancar.
    // rootMargin con -8% abajo: espera a que el elemento asome un poco antes de animarlo.
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
          .forEach((e, i) => {
            const el = e.target as HTMLElement;
            el.style.setProperty("--rd", `${Math.min(i, 6) * 90}ms`);
            el.classList.add("is-in");
            io.unobserve(el);
          });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );

    const bar = barRef.current;
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      const max = html.scrollHeight - vh;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
      for (const el of plxEls) {
        const r = el.getBoundingClientRect();
        // Los que estan lejos de la pantalla no se tocan, asi no se recalcula estilo de gusto.
        if (r.bottom < -200 || r.top > vh + 200) continue;
        // Distancia entre el centro de la pantalla y el centro del elemento, dividida por la
        // distancia maxima posible mientras se ve (media pantalla mas medio elemento).
        // Por ejemplo una foto de 400 px centrada da 0, y con su borde de arriba tocando
        // el borde de abajo de la pantalla da -1.
        const p = (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2);
        el.style.setProperty("--plx", p.toFixed(4));
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    };

    const scan = () => {
      if (!live) return;
      document.querySelectorAll(".rb [data-r]").forEach((el) => {
        if (seen.has(el)) return;
        seen.add(el);
        io.observe(el);
      });
      plxEls = Array.from(document.querySelectorAll<HTMLElement>(".rb [data-plx], .rb [data-drift]"));
      onScroll();
    };

    // Varias mutaciones seguidas (React monta de a muchos nodos) se juntan en un solo escaneo por cuadro.
    let scanQueued = false;
    const mo = new MutationObserver(() => {
      if (scanQueued) return;
      scanQueued = true;
      requestAnimationFrame(() => {
        scanQueued = false;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    scan();
    // En cada navegacion el template vuelve a avisar; alcanza con volver a escanear.
    const onReady = () => {
      live = true;
      scan();
    };
    window.addEventListener("rb:page-ready", onReady);

    // La luz solo tiene sentido con mouse: en el celular el dedo tapa justo donde estaria.
    // Las coordenadas se guardan y se escriben en el proximo cuadro, para no recalcular estilos
    // en cada evento (el mouse puede disparar mas eventos que cuadros por segundo).
    let lastMove: PointerEvent | null = null;
    let moveQueued = false;
    const paintLight = () => {
      moveQueued = false;
      const e = lastMove;
      if (!live || !e || !(e.target instanceof Element)) return;
      for (const el of [e.target.closest<HTMLElement>(".rb .lift"), e.target.closest<HTMLElement>(".rb .sheet")]) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        // El mouse y el rect vienen en px de pantalla, pero --mx y --my se usan adentro de .rb, que en
        // desktop puede tener zoom (la escala por alto de ribera.css). Ahi cada px de CSS se dibuja mas
        // chico, asi que hay que dividir por el zoom o la luz queda corrida hacia la esquina.
        // Por ejemplo con zoom 0.8 y el mouse a 400px del borde de la card, se escribe 500px.
        const z = cssZoom(el);
        el.style.setProperty("--mx", `${Math.round((e.clientX - r.left) / z)}px`);
        el.style.setProperty("--my", `${Math.round((e.clientY - r.top) / z)}px`);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      lastMove = e;
      if (moveQueued) return;
      moveQueued = true;
      requestAnimationFrame(paintLight);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    document.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("rb:page-ready", onReady);
      document.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <div ref={barRef} className="rb-progress" aria-hidden="true" />;
}

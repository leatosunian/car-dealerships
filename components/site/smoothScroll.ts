// Scroll suave hecho a mano. Lo usa el listado del stock (StockView) para subir al principio de los
// resultados cuando cambias un filtro o de pagina.
//
// Por que no alcanza con scrollIntoView y behavior smooth: Chrome lo hace instantaneo cuando el sistema
// operativo tiene las animaciones desactivadas (en Windows pasa seguido), y en este sitio se decidio
// mantener las animaciones igual (ver el final de ribera.css). Asi que la animacion la hacemos nosotros.
//
// el: el elemento al que hay que llegar. Respeta su scroll-margin-top, igual que scrollIntoView, asi
// que con el scroll-mt-24 de la seccion de resultados frena 96px antes y no queda abajo del header.

let cancelPrev: (() => void) | null = null;

// Zoom total que le toca a un elemento, contando el de sus padres. En desktop .rb lleva un zoom segun
// el alto de la ventana (ver ribera.css), y las medidas de pantalla (getBoundingClientRect, el mouse)
// no coinciden con los px de CSS: con zoom 0.8 un margen de 96px en el CSS ocupa 77 en pantalla.
// currentCSSZoom lo dan los navegadores de 2024 en adelante; si no existe se toma 1, que es lo que
// pasaba antes de tener la escala.
export function cssZoom(el: Element) {
  return (el as Element & { currentCSSZoom?: number }).currentCSSZoom ?? 1;
}

// El scroll-margin-top del elemento en px de pantalla, listo para comparar con getBoundingClientRect.
// Lo usan smoothScrollTo y StockView para saber si la lista de resultados quedo arriba del header.
export function scrollMarginPx(el: Element) {
  return (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) * cssZoom(el);
}

export function smoothScrollTo(el: HTMLElement) {
  // Si habia otra animacion corriendo (por ejemplo dos filtros tocados seguidos) la cortamos, si no
  // las dos pelean por el scroll y la pagina tiembla.
  cancelPrev?.();

  const margin = scrollMarginPx(el);
  const start = window.scrollY;
  // El destino no puede pasar del maximo scrolleable, si no la animacion termina pegada al fondo
  // esperando un valor que nunca llega.
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const target = Math.max(0, Math.min(max, start + el.getBoundingClientRect().top - margin));
  const dist = target - start;
  if (Math.abs(dist) < 2) return;

  // La duracion crece con la distancia pero con tope: subir 300px tarda 450ms y subir 3000px tarda
  // 900ms, no 5 segundos.
  const duration = Math.min(900, Math.max(450, Math.abs(dist) * 0.5));
  const t0 = performance.now();
  let raf = 0;

  // Si el usuario mueve la rueda o toca la pantalla en el medio, le devolvemos el control.
  const stop = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    cancelPrev = null;
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  cancelPrev = stop;

  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / duration);
    // Curva ease in out cubica: arranca lento, acelera en el medio y frena al llegar. La rama de abajo
    // es la segunda mitad espejada, por eso el 1 menos.
    const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    window.scrollTo(0, start + dist * e);
    if (p < 1) raf = requestAnimationFrame(step);
    else stop();
  };
  raf = requestAnimationFrame(step);
}

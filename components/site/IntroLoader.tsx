"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { site } from "@/lib/site";
import { Letters } from "./Split";
import { Mark } from "./icons";

// Pantalla de carga que se ve al entrar al sitio publico, una sola vez por pestaña.
// La idea sale del nombre: Ribera es la orilla. El nombre aparece parado sobre una linea amarilla
// (la orilla) y abajo se refleja en el agua, ondulado. La linea crece con la carga real de la pagina
// y cuando llega a 100 la pantalla se parte justo por la orilla: la mitad de arriba sube, la de abajo
// baja, y en el medio aparece el hero, que arranca su propia animacion en ese momento.
//
// Quien decide si se muestra es el script en linea de app/(home)/layout.tsx, que corre antes de pintar:
// si en sessionStorage no esta rb-intro, le pone la clase rb-loading al html. Sin esa clase el CSS
// deja el loader en display none, asi que en las visitas siguientes no hay ni un parpadeo.
// Para verlo de nuevo alcanza con abrir otra pestaña o entrar con ?intro en la URL.

// Tiempo minimo en pantalla, en ms. Las letras terminan de subir a los 1,7 s mas o menos,
// asi que aunque la pagina cargue al toque se espera a que la animacion se lea completa.
const MIN_MS = 2300;
// Tope por si algo de la pagina nunca termina de cargar (una foto colgada, por ejemplo).
const MAX_MS = 6500;
// Cuanto espera con el 100 en pantalla antes de abrir, y cuanto dura la apertura (igual que en motion.css).
const HOLD_MS = 420;
const OPEN_MS = 1300;

export default function IntroLoader() {
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const html = document.documentElement;
    // Si el script del layout decidio no mostrarlo (o ya lo cerro el seguro de 9 s) no hay nada que hacer:
    // sin rb-loading el CSS lo deja en display none, asi que queda montado pero no se ve ni ocupa lugar.
    if (!html.classList.contains("rb-loading")) return;
    const root = rootRef.current!;
    let ready = false;
    let raf = 0;
    const timers: number[] = [];

    // Listo es: la ventana termino de cargar (fotos del hero incluidas) y las fuentes estan.
    // performance.now cuenta desde que arranco la navegacion, asi que el tiempo que tardo
    // en hidratar React tambien suma para el minimo.
    const loaded = document.readyState === "complete" ? Promise.resolve() : new Promise<void>((r) => window.addEventListener("load", () => r(), { once: true }));
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.all([loaded, fonts]).then(() => {
      const wait = Math.max(0, MIN_MS - performance.now());
      timers.push(window.setTimeout(() => (ready = true), wait));
    });
    timers.push(window.setTimeout(() => (ready = true), Math.max(0, MAX_MS - performance.now())));

    // El progreso que se muestra persigue a un objetivo. Mientras no esta listo, el objetivo
    // se acerca al 90% cada vez mas lento (curva exponencial con 1,4 s de constante), asi
    // nunca se queda quieto pero tampoco llega a 100 antes de tiempo. Cuando esta listo el objetivo pasa a 1.
    // En cada cuadro el valor recorre el 7% de lo que le falta, por eso frena suave al llegar.
    // Por ejemplo a los 1,4 s el objetivo es 0,9 por (1 menos 0,37), o sea 0,57.
    let shown = 0;
    const tick = () => {
      const t = performance.now();
      const target = ready ? 1 : 0.9 * (1 - Math.exp(-t / 1400));
      shown += (target - shown) * 0.07;
      if (ready && shown > 0.996) shown = 1;
      root.style.setProperty("--p", shown.toFixed(4));
      if (countRef.current) countRef.current.textContent = String(Math.round(shown * 100)).padStart(2, "0");
      if (shown < 1) {
        raf = requestAnimationFrame(tick);
        return;
      }
      // Llego a 100: la orilla brilla un instante y despues se abre.
      root.classList.add("is-done");
      timers.push(window.setTimeout(() => {
        root.classList.add("is-out");
        // Sacar rb-loading libera el scroll y despausa todas las animaciones del sitio (ver motion.css),
        // asi el hero empieza a entrar mientras las dos mitades se separan.
        html.classList.remove("rb-loading");
        try { sessionStorage.setItem("rb-intro", "1"); } catch {}
        timers.push(window.setTimeout(() => setGone(true), OPEN_MS));
      }, HOLD_MS));
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={rootRef} className="rb-loader" role="progressbar" aria-label={`Cargando ${site.fullName}`}>
      {/* Filtro de agua para el reflejo: ruido fractal que desplaza el texto de costado y se mueve solo.
          baseFrequency tiene dos valores, el primero horizontal y el segundo vertical; el vertical es
          mucho mas alto, por eso las ondas salen finitas y apaisadas como en un rio. */}
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <filter id="rb-ld-water" x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.008 0.11" numOctaves="2" seed="4">
            <animate attributeName="baseFrequency" dur="7s" values="0.008 0.11;0.012 0.15;0.008 0.11" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale="14" />
        </filter>
      </svg>

      {/* Mitad de arriba: tierra firme. El nombre se apoya en el borde de abajo, que es la orilla. */}
      <div className="ld-half ld-top">
        <div className="ld-corner left-5 top-5 flex items-center lg:left-9 lg:top-8">
          <Mark size={38} radius={13} />
          <span className="flex flex-col leading-[1.15]">
            <span className="text-[15px] font-semibold tracking-[-0.02em]" style={{ color: "var(--paper)" }}>{site.fullName}</span>
            <span className="text-[12.5px]">Desde {site.since}</span>
          </span>
        </div>
        <span className="ld-corner right-5 top-6 hidden items-center text-[13px] sm:flex lg:right-9 lg:top-9">0km · Usados · Financiación</span>
        <p className="ld-word" aria-hidden="true">
          <Letters text={site.name} />
          <span className="ltr ld-dot" style={{ "--i": site.name.length } as CSSProperties}>.</span>
        </p>
      </div>

      {/* Mitad de abajo: el agua. Mismo nombre espejado, mas apagado y pasado por el filtro de ondas. */}
      <div className="ld-half ld-bot">
        <p className="ld-word ld-reflex" aria-hidden="true">
          <Letters text={site.name} />
          <span className="ltr ld-dot" style={{ "--i": site.name.length } as CSSProperties}>.</span>
        </p>
        <div className="ld-corner bottom-5 left-5 flex items-end lg:bottom-8 lg:left-9">
          <span ref={countRef} className="num text-[44px] font-semibold leading-[0.8] tracking-[-0.05em] lg:text-[64px]" style={{ color: "var(--paper)" }}>00</span>
          <span className="pb-0.5 text-[13px]">Preparando el stock</span>
        </div>
      </div>

      {/* La orilla. Crece desde el centro hacia los costados con --p (de 0 a 1), que escribe el efecto de arriba. */}
      <span className="ld-line" aria-hidden="true" />
    </div>
  );
}

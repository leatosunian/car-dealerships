"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// A donde queria ir la persona cuando la frenamos: un link que toco (con su elemento, para
// volver a hacerle click y que siga su camino normal) o el boton atras del navegador.
type Pending = { kind: "link"; href: string; el: HTMLAnchorElement } | { kind: "back" };

// Frena la salida de una pantalla con cambios sin guardar y deja que la pantalla muestre su
// propio modal. La usa el editor de vehiculos en la edicion (stock/[id]).
// dirty: si hay cambios sin guardar. Mientras sea false no se toca nada.
// Devuelve pending (null si no hay salida frenada), leave() para irse igual y stay() para quedarse.
//
// El App Router no tiene un evento de "antes de cambiar de ruta", asi que se cubren a mano las
// tres formas de irse:
// 1. Click en un link interno (menu, migas, etc): se escucha en window en fase de captura, que corre
//    antes que el onClick del Link de Next y que el listener de NavProgress (que esta en document),
//    y se corta ahi.
// 2. Boton atras del navegador: se agrega una entrada extra al historial con la misma URL. Al tocar
//    atras se sale de esa entrada pero se queda en la misma pantalla; ahi se vuelve a poner la entrada
//    y se muestra el modal.
// 3. Cerrar la pestaña o recargar: eso lo sigue cubriendo el beforeunload del editor, con el cartel
//    del navegador, porque ahi el navegador no deja mostrar un modal propio.
export function useLeaveGuard(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<Pending | null>(null);
  // Se prende justo antes de irse de verdad, para que los propios listeners no vuelvan a frenar.
  const leaving = useRef(false);
  // Si ya agregamos la entrada extra al historial, para no apilar una por cada cambio.
  const guarded = useRef(false);

  useEffect(() => {
    if (!dirty) return;

    function onClick(e: MouseEvent) {
      if (leaving.current) return;
      // Ctrl, Cmd, Shift o la rueda abren en otra pestaña o ventana, y la pantalla se queda donde esta.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement).closest("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      // Un link a la misma pantalla o a un #ancla no se va a ningun lado.
      if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      e.stopPropagation();
      setPending({ kind: "link", href: url.href, el: a });
    }

    // Se copia el state que guarda Next en el historial. Si la entrada nueva no lo tiene, el
    // router de Next la toma como ajena y recarga toda la pagina al volver a ella.
    if (!guarded.current) {
      history.pushState({ ...history.state, gfGuard: true }, "", location.href);
      guarded.current = true;
    }

    function onPop() {
      if (leaving.current) return;
      // Tocaron atras: se salio de la entrada extra y se quedo en la misma URL. Se vuelve a poner
      // la entrada para que un segundo atras tambien pase por aca, y se pregunta.
      history.pushState({ ...history.state, gfGuard: true }, "", location.href);
      setPending({ kind: "back" });
    }

    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
    };
  }, [dirty]);

  // Si guardaron o deshicieron los cambios, la entrada extra ya no hace falta. Se saca volviendo
  // una atras; como es la misma URL no se nota, y leaving evita que el popstate abra el modal.
  useEffect(() => {
    if (dirty || !guarded.current || leaving.current) return;
    guarded.current = false;
    if (history.state?.gfGuard) history.back();
  }, [dirty]);

  // Se va a donde queria ir. Para un link se le vuelve a hacer click, asi pasa por el Link de Next
  // y por la barra de carga como cualquier navegacion. Para atras son dos pasos: la entrada extra y
  // la pantalla anterior de verdad.
  const go = useCallback(
    (p: Pending) => {
      if (p.kind === "back") {
        history.go(-2);
      } else if (p.el.isConnected) {
        p.el.click();
      } else {
        router.push(p.href);
      }
    },
    [router]
  );

  const leave = useCallback(() => {
    if (!pending) return;
    leaving.current = true;
    setPending(null);
    go(pending);
  }, [pending, go]);

  // Guardar y despues irse. leaving se prende antes de guardar a proposito: al guardar, dirty pasa
  // a false y el efecto de arriba sacaria la entrada extra del historial con un history.back();
  // si eso se cruza con el go(-2) de atras, el navegador termina en cualquier lado.
  // persist: la funcion que guarda, tiene que devolver true si salio bien. Si falla, se apaga
  // leaving y la persona sigue en la pantalla con sus cambios.
  const saveAndLeave = useCallback(
    async (persist: () => Promise<boolean>) => {
      const p = pending;
      if (!p) return;
      leaving.current = true;
      setPending(null);
      if (await persist()) {
        go(p);
      } else {
        leaving.current = false;
      }
    },
    [pending, go]
  );

  const stay = useCallback(() => setPending(null), []);

  return { pending, leave, stay, saveAndLeave };
}

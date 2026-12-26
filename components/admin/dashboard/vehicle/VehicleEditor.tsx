"use client";

import { readJson } from "@/lib/read-json";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { v4 as uuidv4 } from "uuid";
import { Eye, EyeOff, ExternalLink, ImagePlus, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import LoaderFullscreen from "@/components/admin/LoaderFullscreen";
import { Skeleton } from "@/components/admin/grafito/ui";
import EquipmentPanel from "./EquipmentPanel";
import FieldEditor from "./FieldEditor";
import PhotoManager from "./PhotoManager";
import { usePhotos } from "./usePhotos";
import { useLeaveGuard } from "./useLeaveGuard";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  EMPTY_VEHICLE,
  FIELDS,
  Field,
  VehicleData,
  autoName,
  displayValue,
  fromApi,
  isEmpty,
  sameValue,
  toPayload,
} from "./fields";

// Datos que se cargan en el panel de equipamiento. No estan en FIELDS, por eso hay que sumarlos
// aparte al contar los cambios sin guardar.
const EQUIPMENT_KEYS = ["equipment", "extras"];

// true en pantallas de celular. Decide si el editor de cada dato es un popover o una hoja de abajo.
// Arranca en false en el servidor y se corrige al montar, por eso no hay diferencia de hidratacion.
function useIsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const set = () => setM(mq.matches);
    set();
    mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  return m;
}

// Editor de vehiculo sobre la ficha (opcion 4 de la maqueta). La misma pantalla sirve para
// cargar uno nuevo (sin uuid) y para editar uno existente (con uuid).
// Se ve como la publicacion del sitio: cada dato es un boton que abre su editor, y la barra
// de abajo junta los cambios para guardarlos de una.
// En edicion las fotos se guardan al instante; los datos y el equipamiento esperan al boton
// Guardar. En el alta todo espera al primer Guardar, que crea el auto y recien ahi sube las fotos.
export default function VehicleEditor({ uuid }: { uuid?: string }) {
  const creating = !uuid;
  const router = useRouter();
  const { toast } = useToast();
  const mobile = useIsMobile();

  const [data, setData] = useState<VehicleData>(EMPTY_VEHICLE);
  const [original, setOriginal] = useState<VehicleData>(EMPTY_VEHICLE);
  const [loading, setLoading] = useState(!creating);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [active, setActive] = useState<string | null>(null);
  // Pasa a true la primera vez que tocan Guardar con obligatorios vacios. Desde ahi esos datos se
  // pintan en rojo con su mensaje, y cada uno se apaga solo apenas lo completan.
  const [showErrors, setShowErrors] = useState(false);
  const [photosOpen, setPhotosOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [slide, setSlide] = useState(0);
  const [branches, setBranches] = useState<{ value: string; label: string }[]>([]);
  // Mientras nadie toque el nombre a mano, se arma solo con marca, modelo y version.
  const [nameTouched, setNameTouched] = useState(!creating);
  const anchors = useRef<Record<string, HTMLElement | null>>({});

  const photos = usePhotos(uuid || null);

  // Campos con las sucursales reales. Si no hay sucursales cargadas, el dato ni aparece.
  const fields: Field[] = useMemo(
    () =>
      FIELDS.map((f) => (f.key === "branchID" ? { ...f, options: branches, when: () => branches.length > 0 } : f)),
    [branches]
  );
  const byKey = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, f])), [fields]);
  const visible = useMemo(() => fields.filter((f) => !f.when || f.when(data)), [fields, data]);
  const missing = useMemo(() => visible.filter((f) => f.required && isEmpty(data[f.key])), [visible, data]);

  useEffect(() => {
    fetch("/api/branches", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => Array.isArray(d?.branches) && setBranches(d.branches.map((b: any) => ({ value: b._id, label: b.branchName }))))
      .catch(() => null);
  }, []);

  useEffect(() => {
    if (creating) return;
    let alive = true;
    (async () => {
      try {
        const car = await fetch(`/api/cars/${uuid}`, { cache: "no-store" }).then((r) => r.json());
        if (!alive) return;
        if (!car || !car.uuid) {
          setNotFound(true);
          return;
        }
        const d = fromApi(car);
        setData(d);
        setOriginal(d);
      } catch {
        if (alive) setNotFound(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [creating, uuid]);

  // Que datos cambiaron respecto de lo guardado. Marcar varios items de equipamiento cuenta como un solo cambio.
  const changedKeys = useMemo(() => {
    if (creating) return [];
    return [...fields.map((f) => f.key), "currency", ...EQUIPMENT_KEYS].filter((k) => !sameValue(data[k], original[k]));
  }, [creating, fields, data, original]);
  const dirty = creating ? Object.keys(EMPTY_VEHICLE).some((k) => !isEmpty(data[k]) && !sameValue(data[k], EMPTY_VEHICLE[k])) || photos.photos.length > 0 : changedKeys.length > 0;

  // Aviso del navegador si cierran la pestaña con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  // Modal de "tenes cambios sin guardar" al irse de la edicion por un link o con el boton atras.
  // En el alta no se usa: ahi no hay un estado guardado con el que comparar.
  const guard = useLeaveGuard(!creating && dirty);

  const change = useCallback(
    (key: string, value: any) => {
      setData((d) => {
        const next = { ...d, [key]: value };
        // Nombre automatico: si cambian marca, modelo, version o motor y el nombre nunca se toco a mano, se rearma.
        if (!nameTouched && ["brand", "modelName", "version", "motor"].includes(key)) next.name = autoName(next);
        // Un 0 km tiene 0 kilometros, asi que se completa solo si todavia no los cargaron.
        if (key === "condition" && value === "NEW" && isEmpty(next.kilometers)) next.kilometers = 0;
        return next;
      });
      if (key === "name") setNameTouched(true);
    },
    [nameTouched]
  );

  // Lista que recorren las flechas del editor: todos los datos visibles en el orden de la ficha.
  const navKeys = visible.map((f) => f.key);
  const activeField = active ? byKey[active] : null;
  const idx = active ? navKeys.indexOf(active) : -1;
  const prevField = idx > 0 ? byKey[navKeys[idx - 1]] : null;
  const nextField = idx >= 0 && idx < navKeys.length - 1 ? byKey[navKeys[idx + 1]] : null;

  function open(key: string) {
    setActive(key);
  }
  function closeEditor() {
    setActive(null);
  }

  // Devuelve true si se guardo, asi el modal de salida sabe si puede seguir a la otra pantalla.
  // refresh: si se vuelven a pedir los datos del servidor despues de guardar. Desde el modal de
  // salida va en false, porque la pantalla se va igual y el refresh se cruzaba con la navegacion.
  async function save({ refresh = true }: { refresh?: boolean } = {}): Promise<boolean> {
    // Con obligatorios vacios no se manda nada: se marcan en rojo, se sale de la vista previa
    // (si no, no se verian) y se lleva la pantalla al primero que falta.
    if (missing.length) {
      setShowErrors(true);
      setPreview(false);
      // Se espera un cuadro para que, si venia de la vista previa, el boton del dato ya exista.
      requestAnimationFrame(() => {
        // Se va al que esta mas arriba en la pantalla y no al primero de la lista de campos, porque
        // el orden de la lista no es el de la ficha: por ejemplo Marca va antes que el nombre en la
        // lista pero en la ficha queda mas abajo, y saltar ahi dejaba el nombre en rojo fuera de vista.
        const el = missing
          .map((f) => anchors.current[f.key])
          .filter((a): a is HTMLElement => !!a)
          .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0];
        el?.scrollIntoView({ block: "center", behavior: "smooth" });
        el?.focus({ preventScroll: true });
      });
      toast({
        description: missing.length === 1 ? `Falta completar ${missing[0].label.toLowerCase()}.` : `Faltan ${missing.length} datos obligatorios. Están marcados en rojo.`,
        variant: "destructive",
      });
      return false;
    }
    if (creating) {
      await create();
      return false;
    }
    setBusy("Guardando cambios");
    try {
      const res = await fetch(`/api/cars/${uuid}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toPayload(data)),
      }).then(readJson);
      const d = fromApi(res);
      setData(d);
      setOriginal(d);
      toast({ description: "Cambios guardados." });
      if (refresh) router.refresh();
      return true;
    } catch {
      toast({ description: "No se pudieron guardar los cambios.", variant: "destructive" });
      return false;
    } finally {
      setBusy(null);
    }
  }

  // Botones del modal de salida. Guardar y salir solo sigue si el guardado salio bien: si falta
  // un obligatorio, save ya cierra con los datos en rojo y la persona se queda a completarlos.
  function saveAndLeave() {
    guard.saveAndLeave(() => save({ refresh: false }));
  }

  // Alta: crea el auto con todos sus datos, sube la cola de fotos y pasa a la pantalla de edicion
  // del auto nuevo. Si algo falla despues de crear el auto, igual se va a la edicion:
  // el auto ya existe y desde ahi se pueden reintentar las fotos.
  async function create() {
    setBusy("Creando el vehículo");
    const newUUID = uuidv4();
    try {
      const car = await fetch("/api/cars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...toPayload(data), uuid: newUUID }),
      }).then(readJson);
      if (photos.photos.length) {
        await photos.uploadQueued(car.uuid, (n, total) => setBusy(`Subiendo fotos ${n} de ${total}`));
      }
      toast({ description: data.show ? "Vehículo cargado y publicado." : "Vehículo cargado. Todavía no se ve en el sitio." });
      setOriginal(data);
      router.replace(`/admin/dashboard/stock/${car.uuid}`);
    } catch {
      setBusy(null);
      toast({ description: "No se pudo crear el vehículo.", variant: "destructive" });
    }
  }

  // Un dato de la ficha. En modo edicion es un boton con su lapiz; vacio muestra "+ Agregar".
  // En "Ver como cliente" es texto plano y los vacios directamente no se muestran.
  // Es una funcion que devuelve JSX y no un componente a proposito: un componente declarado adentro
  // del render cambia de identidad en cada render, React lo vuelve a montar y el popover quedaria
  // anclado a un boton que ya no existe.
  function ed(k: string, { className = "", children, empty }: { className?: string; children?: React.ReactNode; empty?: string } = {}) {
    const f = byKey[k];
    if (!f || (f.when && !f.when(data))) return null;
    const value = displayValue(f, data);
    if (preview) {
      if (!value) return null;
      return <div className={`gf-ve-ro ${className}`}>{children ?? value}</div>;
    }
    const changed = changedKeys.includes(k) || (k === "price" && changedKeys.includes("currency"));
    // Error solo despues del primer intento de guardar, asi al entrar al alta no aparece todo en rojo.
    const error = showErrors && f.required && !value;
    // Las filas de las tarjetas ya llevan el asterisco en la etiqueta de la izquierda, por eso
    // ahi no se repite adentro del boton.
    const inline = className.includes("gf-ed-inline");
    return (
      <button
        type="button"
        ref={(el) => {
          anchors.current[k] = el;
        }}
        className={`gf-ed ${className}${value ? "" : " is-empty"}${changed ? " is-changed" : ""}${error ? " is-error" : ""}${active === k ? " is-active" : ""}`}
        onClick={() => open(k)}
        aria-label={`Editar ${f.label}${value ? `: ${value}` : ""}${f.required ? ", obligatorio" : ""}`}
        aria-invalid={error || undefined}
      >
        {value ? (
          children ?? value
        ) : (
          <span className="gf-ed-add">
            + {empty || f.label}
            {f.required && !inline && <span className="gf-req" aria-hidden="true">*</span>}
            {error && !inline && <span className="gf-ed-err">Este dato es obligatorio</span>}
          </span>
        )}
        <span className="gf-ed-pen" aria-hidden="true">
          <Pencil size={12} />
        </span>
      </button>
    );
  }

  // Fila de las tarjetas de abajo (ficha tecnica y estado): etiqueta a la izquierda, valor a la derecha.
  function row(k: string) {
    const f = byKey[k];
    if (!f || (f.when && !f.when(data))) return null;
    // En la vista previa los vacios no van, y los de si o no solo cuando son un si: al cliente no se
    // le muestra que un auto no tiene VTV o no se financia.
    if (preview && (!displayValue(f, data) || (f.kind === "yesno" && !data[k]))) return null;
    return (
      <div className="gf-ve-row">
        <span>
          {f.label}
          {!preview && f.required && <span className="gf-req" aria-hidden="true">*</span>}
        </span>
        {ed(k, { className: "gf-ed-inline", empty: "Agregar" })}
      </div>
    );
  }

  // Tarjeta con todos los datos de una seccion, en el orden de FIELDS. Si ninguno se ve (por ejemplo
  // el historial de un 0 km, o la vista previa de algo sin cargar) la tarjeta no aparece.
  function card(title: string, section: Field["section"], note?: string) {
    const rows = fields
      .filter((f) => f.section === section)
      .map((f) => ({ key: f.key, node: row(f.key) }))
      .filter((r) => r.node);
    if (!rows.length) return null;
    return (
      <section className="gf-card">
        <h2>{title}</h2>
        {note && <p className="gf-ve-note">{note}</p>}
        {rows.map((r) => (
          <React.Fragment key={r.key}>{r.node}</React.Fragment>
        ))}
      </section>
    );
  }

  if (notFound) {
    return (
      <div className="gf-empty">
        <h3>No encontramos este vehículo</h3>
        <p>Puede que lo hayan borrado. Volvé al listado para ver el stock actual.</p>
        <Link href="/admin/dashboard/stock" className="gf-btn dark">
          Ir a Vehículos
        </Link>
      </div>
    );
  }

  if (loading) return <EditorSkeleton />;

  const list = photos.photos;
  const current = list[Math.min(slide, Math.max(0, list.length - 1))];

  return (
    <div className={`gf-ve${preview ? " is-preview" : ""}`}>
      {/* Titulo segun el modo: "Crear vehículo" en el alta y "Editar vehículo" cuando ya existe. */}
      <div className="gf-ve-top">
        <div style={{ minWidth: 0 }}>
          <nav aria-label="Ruta" className="gf-eyebrow">
            <Link href="/admin/dashboard/stock">Vehículos</Link> / {creating ? "Nuevo" : "Editar"}
          </nav>
          <h1 className="gf-title">{creating ? "Crear vehículo" : "Editar vehículo"}</h1>
        </div>
        {!creating && (
          <a className="gf-btn sm" href={`/vehicles/${uuid}`} target="_blank" rel="noreferrer">
            Ver en el sitio <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>

      {!preview && (
        <p className="gf-ve-help">
          {creating ? "Tocá cada parte de la ficha para completarla. Se ve tal cual va a salir en el sitio." : "Tocá cualquier dato para cambiarlo."}{" "}
          Los marcados con <span className="gf-req">*</span> son obligatorios.
        </p>
      )}

      <div className="gf-ve-main">
        {/* Galeria */}
        <div className="gf-ve-gallery">
          {list.length === 0 ? (
            preview ? (
              <div className="gf-ve-photo gf-ve-nophoto">Sin fotos</div>
            ) : (
              <button type="button" className="gf-ve-photo gf-ve-nophoto is-add" onClick={() => setPhotosOpen(true)}>
                <span className="gf-ve-plus">
                  <ImagePlus size={22} />
                </span>
                <strong>Agregar fotos</strong>
                <span>Cámara o galería. Podés elegir varias juntas.</span>
              </button>
            )
          ) : (
            <div className="gf-ve-photo">
              <AnimatePresence mode="popLayout" initial={false}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <motion.img
                  key={current?.id}
                  src={current?.url}
                  alt={data.name || "Foto del vehículo"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                />
              </AnimatePresence>
              {/* Tocar la foto grande abre el gestor de fotos, igual que el boton Fotos de abajo.
                  En la vista previa no, porque ahi se ve como el cliente y no se edita nada. */}
              {!preview && (
                <button type="button" className="gf-ve-photo-open" aria-label="Editar fotos" onClick={() => setPhotosOpen(true)} />
              )}
              <span className="gf-ve-count num">
                {Math.min(slide, list.length - 1) + 1} / {list.length}
              </span>
              {!preview && (
                <button type="button" className="gf-btn sm gf-ve-photobtn" onClick={() => setPhotosOpen(true)}>
                  <Pencil size={14} aria-hidden="true" /> Fotos · {list.length}
                </button>
              )}
            </div>
          )}
          {list.length > 1 && (
            <div className="gf-ve-thumbs" role="list">
              {list.map((p, i) => (
                <button key={p.id} type="button" role="listitem" aria-label={`Ver foto ${i + 1}`} aria-current={i === slide} onClick={() => setSlide(i)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Titulo, precio y datos principales */}
        <div className="gf-ve-info">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {ed("status", { className: "gf-ed-pill", children: <span className={`gf-ve-status s-${data.status}`}>{displayValue(byKey.status, data)}</span> })}
            {ed("show", { className: "gf-ed-pill", children: <span className={`gf-ve-status ${data.show ? "s-show" : "s-hidden"}`}>{data.show ? "Visible en el sitio" : "Oculto del sitio"}</span> })}
          </div>
          {ed("name", { className: "gf-ve-title", empty: "Nombre de la publicación" })}
          {ed("price", { className: "gf-ve-price", empty: "Precio", children: <span className="num">{displayValue(byKey.price, data)}</span> })}
          <div className="gf-ve-specs">
            {["year", "kilometers", "gearbox", "gas"].map((k) => (
              <React.Fragment key={k}>
                {ed(k, {
                  className: "gf-ve-spec",
                  empty: byKey[k].label,
                  children: (
                    <>
                      <span className="lbl">{byKey[k].label}</span>
                      <span className="val num">{displayValue(byKey[k], data)}</span>
                    </>
                  ),
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="gf-ve-cards">
        {card("Datos principales", "main")}
        {card("Ficha técnica", "tech")}
      </div>

      <EquipmentPanel data={data} preview={preview} changed={EQUIPMENT_KEYS.some((k) => changedKeys.includes(k))} onChange={change} />

      <div className="gf-ve-cards" style={{ marginTop: 20 }}>
        {card("Historial y papeles", "history")}
        {card("Estado de la unidad", "state")}
        {/* En la vista previa no va, porque el cliente no lo ve nunca. */}
        {!preview && card("Interno", "internal", "Solo lo ve tu equipo. No se publica en ningún lado.")}
      </div>

      {(!preview || !isEmpty(data.description)) && (
        <section className="gf-card" style={{ marginTop: 20 }}>
          <h2>Descripción</h2>
          {ed("description", { className: "gf-ve-desc", empty: "Agregar descripción" })}
        </section>
      )}

      {/* Espacio para que la barra flotante no tape el final de la ficha. */}
      <div style={{ height: 110 }} />

      {/* En el alta la barra son solo dos botones: lo que falta ya se ve en la ficha con los
          asteriscos, y si tocan Guardar antes de tiempo se marca en rojo. En la edicion queda el
          contador de cambios, que si sirve para saber que hay algo sin guardar. */}
      <div className={`gf-ve-bar${creating ? " is-new" : ""}`} role="region" aria-label="Guardar">
        {!creating && (
          <span className="gf-ve-bar-txt">
            {changedKeys.length ? (
              <>
                <strong className="num">
                  {changedKeys.length} {changedKeys.length === 1 ? "cambio" : "cambios"}
                </strong>{" "}
                <span className="mut2 gf-hide-sm">sin guardar</span>
              </>
            ) : (
              <span className="mut2">Sin cambios</span>
            )}
          </span>
        )}
        {creating ? (
          // En el alta no hay nada que "editar" todavia, asi que en vez del par Editar / Ver como cliente
          // va un solo boton que alterna entre la vista previa y seguir cargando. El ojo cambia a
          // tachado cuando ya se esta en la vista previa, para que se entienda que vuelve a editar.
          <button type="button" className="gf-btn sm gf-ve-ghost" aria-pressed={preview} onClick={() => setPreview((p) => !p)}>
            {preview ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
            {preview ? "Seguir cargando" : "Vista previa"}
          </button>
        ) : (
          <div className="gf-seg dark" role="group" aria-label="Vista">
            <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>
              <span>Editar</span>
            </button>
            <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>
              {/* En el celular no entra el texto completo al lado de Guardar, asi que queda solo "Ver". */}
              <span>
                Ver<span className="gf-hide-sm"> como cliente</span>
              </span>
            </button>
          </div>
        )}
        {!creating && changedKeys.length > 0 && (
          <button type="button" className="gf-btn sm gf-ve-ghost gf-hide-sm" onClick={() => setData(original)}>
            Descartar
          </button>
        )}
        <button type="button" className="gf-btn sm gf-ve-cta" disabled={!creating && !changedKeys.length} onClick={() => save()}>
          {creating ? "Guardar vehículo" : "Guardar"}
        </button>
      </div>

      <FieldEditor
        field={activeField}
        data={data}
        original={original}
        anchors={anchors}
        mobile={mobile}
        index={Math.max(0, idx)}
        total={navKeys.length}
        prev={prevField}
        next={nextField}
        onChange={change}
        onGo={(k) => setActive(k)}
        onClose={closeEditor}
      />

      <PhotoManager
        open={photosOpen}
        onClose={() => setPhotosOpen(false)}
        photos={list}
        creating={creating}
        error={photos.error}
        onAdd={(files) => {
          photos.setError(null);
          photos.add(files);
        }}
        onRemove={photos.remove}
        onCover={photos.makeCover}
        onMove={photos.move}
      />

      {/* Escape o click afuera cuentan como Seguir editando, que es lo que no pierde nada. */}
      <AlertDialog open={!!guard.pending} onOpenChange={(o) => !o && guard.stay()}>
        <AlertDialogContent className="gf-leave">
          <AlertDialogHeader>
            <AlertDialogTitle>Tenés cambios sin guardar</AlertDialogTitle>
            <AlertDialogDescription>
              {changedKeys.length === 1 ? "Cambiaste 1 dato" : `Cambiaste ${changedKeys.length} datos`} de este vehículo. Si salís sin guardar, se pierden.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="gf-leave-actions">
            <button type="button" className="gf-btn" onClick={guard.stay}>
              Seguir editando
            </button>
            <button type="button" className="gf-btn gf-leave-discard" onClick={guard.leave}>
              Salir sin guardar
            </button>
            <button type="button" className="gf-btn dark" onClick={saveAndLeave}>
              Guardar y continuar
            </button>
          </div>
        </AlertDialogContent>
      </AlertDialog>

      <AnimatePresence>{busy && <LoaderFullscreen key="busy" label={busy} />}</AnimatePresence>
    </div>
  );
}

// Forma fantasma del editor mientras llega el auto: foto grande, titulo, precio y las cuatro fichas.
// Tambien la usan los loading.tsx de stock/add y stock/[id], asi entre la carga de la ruta y la
// del auto se ve una sola forma y no dos skeletons distintos seguidos.
export function EditorSkeleton() {
  return (
    <div role="status" aria-label="Cargando vehículo">
      <Skeleton w={160} h={12} style={{ marginBottom: 18 }} />
      <div className="gf-ve-main">
        <Skeleton h={0} r={20} style={{ aspectRatio: "16 / 10", height: "auto" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Skeleton w={180} h={26} r={999} />
          <Skeleton w="90%" h={40} r={12} />
          <Skeleton w="55%" h={36} r={12} />
          <div className="gf-ve-specs">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} h={68} r={16} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

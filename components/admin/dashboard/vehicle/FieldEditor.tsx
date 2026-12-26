"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { MONTHS, currentMonth } from "@/lib/vehicle/month";
import { Field, VehicleData, displayValue, fmtNumber, parseNumber } from "./fields";

type Props = {
  field: Field | null;
  data: VehicleData;
  original: VehicleData;
  // Los botones de la ficha, uno por dato, con la key del campo como nombre. Viene el ref entero y no
  // el boton ya elegido porque React no deja leer un ref mientras se dibuja la pantalla.
  anchors: React.RefObject<Record<string, HTMLElement | null>>;
  mobile: boolean;
  index: number;
  total: number;
  prev: Field | null;
  next: Field | null;
  onChange: (key: string, value: any) => void;
  onGo: (key: string) => void;
  onClose: () => void;
};

// Editor de un dato del vehiculo. En escritorio es un popover pegado al dato que tocaste en la
// ficha; en el celular es una hoja que sube desde abajo, encima del teclado. El contenido es el
// mismo en los dos casos (FieldBody), solo cambia el envoltorio.
// Las flechas y el boton Siguiente recorren la lista de datos sin cerrar el editor, que es lo que
// hace que cargar un auto desde el celular no sea tocar, cerrar y volver a tocar 20 veces.
export default function FieldEditor(props: Props) {
  const { field, anchors, mobile, onClose } = props;
  const anchorRef = useRef<HTMLElement | null>(null);

  // Guarda el boton del dato que se esta editando, por ejemplo con el campo price el boton del precio.
  // Va en useLayoutEffect porque el popover lee anchorRef en un useEffect, que corre despues: con un
  // useEffect comun leeria el boton del dato anterior y se abriria en el lugar equivocado.
  // No lleva lista de dependencias a proposito: si React vuelve a crear el boton, se toma el nuevo.
  useLayoutEffect(() => {
    anchorRef.current = field ? anchors.current[field.key] ?? null : null;
  });

  // Cuando el editor salta a otro dato, ese dato puede estar fuera de pantalla. Se lo trae al
  // centro para que el popover tenga donde pegarse y se vea que dato se esta editando.
  useEffect(() => {
    if (field) anchorRef.current?.scrollIntoView({ block: mobile ? "start" : "center", behavior: "smooth" });
  }, [field, mobile]);

  if (mobile) {
    return (
      <AnimatePresence>
        {field && (
          <>
            <motion.div
              key="bd"
              className="gf-sheet-bd"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
            />
            <MobileSheet {...props} field={field} />
          </>
        )}
      </AnimatePresence>
    );
  }

  return (
    <PopoverPrimitive.Root open={!!field} onOpenChange={(o) => !o && onClose()}>
      {/* virtualRef deja anclar el popover a cualquier elemento de la ficha sin envolverlo en un
          Trigger. Asi el mismo popover se puede mudar de un dato al otro con Siguiente. */}
      <PopoverPrimitive.Anchor virtualRef={anchorRef as React.RefObject<HTMLElement>} />
      <PopoverPrimitive.Portal>
        {field && (
          <PopoverPrimitive.Content
            key={field.key}
            side="bottom"
            align="start"
            sideOffset={10}
            collisionPadding={16}
            className="gf-pop"
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
              <FieldBody {...props} field={field} />
            </motion.div>
          </PopoverPrimitive.Content>
        )}
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

// Hoja de abajo para el celular. Cuando se abre el teclado, en iOS la pantalla visible se achica
// pero el fixed bottom: 0 sigue pegado al fondo real y la hoja queda tapada. visualViewport
// dice cuanto mide lo que de verdad se ve, asi que se sube la hoja esa diferencia.
// Por ejemplo con una pantalla de 844px y un teclado de 300px, bottom queda en 300px.
function MobileSheet(props: Props & { field: Field }) {
  const controls = useDragControls();
  const [inset, setInset] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return (
    <motion.div
      key="sheet"
      className="gf-sheet"
      role="dialog"
      aria-label={`Editar ${props.field.label}`}
      style={{ bottom: inset }}
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 420, damping: 40 }}
      // Arrastrar la hoja para abajo la cierra, como en las apps nativas. Pasados 80px se cierra.
      // El arrastre solo arranca desde la manija de arriba (dragListener en false), si no al
      // querer seleccionar texto en el input se moveria toda la hoja.
      drag="y"
      dragListener={false}
      dragControls={controls}
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.6 }}
      onDragEnd={(_, info) => info.offset.y > 80 && props.onClose()}
    >
      <div className="gf-sheet-grip" aria-hidden="true" onPointerDown={(e) => controls.start(e)}>
        <span />
      </div>
      <FieldBody {...props} />
    </motion.div>
  );
}

function FieldBody({ field, data, original, index, total, prev, next, onChange, onGo, onClose }: Props & { field: Field }) {
  const changed = displayValue(field, data) !== displayValue(field, original);
  const before = displayValue(field, original);

  function goNext() {
    if (next) onGo(next.key);
    else onClose();
  }

  // Enter pasa al siguiente dato, como un formulario largo. En los textos de varias lineas
  // Enter hace salto de linea y Ctrl+Enter (o Cmd+Enter en Mac) es el que avanza.
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== "Enter") return;
    if (field.kind === "longtext" && !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    goNext();
  }

  function pick(v: any) {
    onChange(field.key, v);
  }

  return (
    <div onKeyDown={onKeyDown} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button type="button" className="gf-round" aria-label={prev ? `Anterior: ${prev.label}` : "Sin dato anterior"} disabled={!prev} onClick={() => prev && onGo(prev.key)}>
          <ChevronLeft size={18} />
        </button>
        <div style={{ flex: 1, textAlign: "center", minWidth: 0 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{field.label}</div>
          <div className="num" style={{ fontSize: 12, color: "var(--muted)" }}>
            {index + 1} de {total}
            {next ? ` · sigue ${next.label}` : ""}
          </div>
        </div>
        <button type="button" className="gf-round" aria-label={next ? `Siguiente: ${next.label}` : "Sin dato siguiente"} disabled={!next} onClick={() => next && onGo(next.key)}>
          <ChevronRight size={18} />
        </button>
      </div>

      {/* La key fuerza a montar un control nuevo en cada dato, asi el autoFocus funciona al pasar de uno a otro. */}
      <div key={field.key}>
        <Control field={field} data={data} onChange={onChange} onPick={pick} />
      </div>

      {(field.hint || (changed && before)) && (
        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.45 }}>
          {changed && before ? `Antes: ${before}. ` : ""}
          {field.hint}
        </p>
      )}

      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" className="gf-btn" style={{ flex: 1 }} onClick={onClose}>
          Listo
        </button>
        {next && (
          <button type="button" className="gf-btn dark" style={{ flex: 1.5, minWidth: 0 }} onClick={goNext}>
            {/* Con una etiqueta larga el texto se corta con puntos en vez de empujar el boton afuera. */}
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Siguiente: {next.label}</span>
            <ChevronRight size={16} style={{ flex: "none" }} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

// El control que corresponde a cada tipo de dato.
function Control({
  field,
  data,
  onChange,
  onPick,
}: {
  field: Field;
  data: VehicleData;
  onChange: (key: string, value: any) => void;
  onPick: (v: any) => void;
}) {
  const v = data[field.key];
  const id = `fe-${field.key}`;

  if (field.kind === "chips" || field.kind === "yesno") {
    const opts = field.kind === "yesno" ? [{ value: true, label: "Sí" }, { value: false, label: "No" }] : field.options || [];
    return (
      <div className="gf-chips" role="radiogroup" aria-label={field.label}>
        {opts.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={v === o.value}
            // Tocar de nuevo la opcion elegida la saca, para poder corregir un dato cargado por error.
            // En los obligatorios y en los de si o no siempre tiene que quedar algo elegido.
            onClick={() => onPick(v === o.value && field.kind === "chips" && !field.required ? "" : o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  }

  if (field.kind === "select") {
    return (
      <select id={id} aria-label={field.label} className="gf-input" value={v ?? ""} autoFocus onChange={(e) => onChange(field.key, e.target.value)}>
        <option value="">Elegí una opción</option>
        {(field.options || []).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }

  if (field.kind === "month") return <MonthControl field={field} value={v ?? ""} onPick={onPick} />;

  if (field.kind === "price") {
    return (
      <div style={{ display: "flex", gap: 8 }}>
        <div className="gf-chips" role="radiogroup" aria-label="Moneda" style={{ flex: "none" }}>
          {["ARS", "USD"].map((c) => (
            <button key={c} type="button" role="radio" aria-checked={data.currency === c} onClick={() => onChange("currency", c)}>
              {c}
            </button>
          ))}
        </div>
        <input
          id={id}
          aria-label="Monto"
          className="gf-input gf-big num"
          inputMode="numeric"
          autoFocus
          value={fmtNumber(v)}
          onChange={(e) => onChange("price", parseNumber(e.target.value))}
        />
      </div>
    );
  }

  if (field.kind === "number") {
    return (
      <div className="gf-numline">
        <input
          id={id}
          aria-label={field.label}
          className="num"
          inputMode="numeric"
          autoFocus
          placeholder={field.placeholder}
          // El año va sin puntos, el resto con separador de miles mientras se tipea.
          value={field.key === "year" ? v ?? "" : fmtNumber(v)}
          onChange={(e) => onChange(field.key, parseNumber(e.target.value))}
        />
        {field.suffix && <span>{field.suffix}</span>}
      </div>
    );
  }

  if (field.kind === "percent") {
    const n = v === "" || v == null ? 0 : Number(v);
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={5}
          aria-label={field.label}
          value={n}
          onChange={(e) => onChange(field.key, Number(e.target.value))}
          style={{ flex: 1, accentColor: "var(--ink)", height: 44 }}
        />
        <span className="num" style={{ width: 56, textAlign: "right", fontSize: 22, fontWeight: 600 }}>
          {v === "" || v == null ? "-" : `${n}%`}
        </span>
      </div>
    );
  }

  if (field.kind === "longtext") {
    return (
      <textarea
        id={id}
        aria-label={field.label}
        className="gf-input"
        rows={4}
        autoFocus
        placeholder={field.placeholder}
        value={v ?? ""}
        onChange={(e) => onChange(field.key, e.target.value)}
        style={{ height: "auto", padding: "12px 14px", resize: "vertical", lineHeight: 1.5 }}
      />
    );
  }

  return (
    <input
      id={id}
      aria-label={field.label}
      className="gf-input"
      autoFocus
      placeholder={field.placeholder}
      value={v ?? ""}
      onChange={(e) => onChange(field.key, e.target.value)}
    />
  );
}

// Mes y año en dos listas. No se usa el input de tipo month del navegador porque Firefox y Safari
// de escritorio lo muestran como un texto comun, y ahi volverian las fechas escritas de cualquier forma.
// El dato sale recien cuando estan los dos, por ejemplo marzo y 2027 dan "2027-03". Mientras falta
// uno se guarda lo elegido aca adentro y se avisa, asi no parece que ya quedo cargado.
function MonthControl({ field, value, onPick }: { field: Field; value: string; onPick: (v: string) => void }) {
  const [year, setYear] = useState(value.slice(0, 4));
  const [month, setMonth] = useState(value.slice(5, 7));

  // La VTV vence para adelante y los demas datos (service, bateria) ya pasaron, por eso las listas
  // de años son distintas. Para la VTV van dos años para atras por si cargan una vencida.
  const now = Number(currentMonth().slice(0, 4));
  const years = field.key === "vtvExpires" ? [now, now + 1, now + 2, now + 3, now - 1, now - 2] : Array.from({ length: 16 }, (_, i) => now - i);
  // Un año guardado que quedo fuera de la lista se agrega, si no el select lo mostraria vacio.
  if (year && !years.includes(Number(year))) years.push(Number(year));

  function set(nextYear: string, nextMonth: string) {
    setYear(nextYear);
    setMonth(nextMonth);
    onPick(nextYear && nextMonth ? `${nextYear}-${nextMonth}` : "");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", gap: 8 }}>
        <select aria-label="Mes" className="gf-input" style={{ flex: 1.4 }} value={month} autoFocus onChange={(e) => set(year, e.target.value)}>
          <option value="">Mes</option>
          {MONTHS.map((name, i) => (
            // MONTHS arranca en 0 y los meses en 1. padStart le pone el cero adelante: enero es "01".
            <option key={name} value={String(i + 1).padStart(2, "0")}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label="Año" className="gf-input num" style={{ flex: 1 }} value={year} onChange={(e) => set(e.target.value, month)}>
          <option value="">Año</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      </div>
      {(month || year) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: "var(--muted)" }}>
          <span role="status">{!year ? "Falta elegir el año." : !month ? "Falta elegir el mes." : ""}</span>
          <button type="button" className="gf-linkbtn" onClick={() => set("", "")}>
            Borrar fecha
          </button>
        </div>
      )}
    </div>
  );
}

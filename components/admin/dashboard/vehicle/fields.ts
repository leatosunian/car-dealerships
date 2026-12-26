import { carBrands } from "@/app/utils/carBrands";
import { formatMonth, isPastMonth } from "@/lib/vehicle/month";
import { COLORS, CONDITIONS, DOORS, DRIVES, FUELS, GEARBOXES, GENERAL_CONDITIONS, TYPES, type Option, labelOf } from "@/lib/vehicle/options";

// Definicion de cada dato editable del vehiculo. El editor sobre la ficha (VehicleEditor) usa esta
// lista para tres cosas: saber que control mostrar en la hoja de edicion, el orden en que avanza
// el boton Siguiente y cuales faltan para poder guardar.
// Los nombres (key) son los mismos del modelo car.ts, asi lo que se edita va directo al PUT.
// El equipamiento no esta aca porque no es un dato suelto: tiene su propio panel (EquipmentPanel).

export type Kind =
  | "text" // una linea, por ejemplo el motor
  | "longtext" // varias lineas, por ejemplo la descripcion
  | "number" // entero con separador de miles, por ejemplo kilometros
  | "price" // moneda mas monto
  | "chips" // pocas opciones, se eligen con un toque
  | "select" // muchas opciones (marcas, sucursales), va con un select nativo que en el celular abre la rueda del sistema
  | "percent" // 0 a 100 con un deslizador, para los neumaticos
  | "month" // mes y año con dos listas, por ejemplo hasta cuando sirve la VTV
  | "yesno"; // si o no

export type Field = {
  key: string;
  label: string;
  kind: Kind;
  // Seccion de la ficha donde vive el dato. "head" es el bloque de titulo, precio y estado, y
  // "specs" las cuatro fichas grandes de abajo del precio. Las demas son tarjetas.
  section: "head" | "specs" | "main" | "tech" | "history" | "state" | "internal" | "about";
  required?: boolean;
  options?: Option[];
  suffix?: string;
  placeholder?: string;
  hint?: string;
  // Algunos datos solo tienen sentido si otro tiene cierto valor. Por ejemplo el vencimiento
  // de la VTV solo se pide si hasVTV es true. Si devuelve false el dato no se muestra ni se cuenta.
  when?: (d: VehicleData) => boolean;
};

// Los datos del vehiculo tal como viajan entre el editor y la API.
export type VehicleData = Record<string, any>;

// El historial y el desgaste no tienen sentido en un 0 km, asi que ahi ni se preguntan.
const isUsed = (d: VehicleData) => d.condition !== "NEW";

export const FIELDS: Field[] = [
  // Bloque principal: lo primero que mira el cliente
  {
    key: "name",
    label: "Nombre de la publicación",
    kind: "text",
    section: "head",
    required: true,
    placeholder: "Por ejemplo Toyota Corolla Cross GR-S 2.0 CVT",
    hint: "Se arma solo con marca, modelo y versión. Si lo cambiás a mano deja de completarse solo.",
  },
  { key: "price", label: "Precio", kind: "price", section: "head", required: true },
  {
    key: "status",
    label: "Estado de venta",
    kind: "chips",
    section: "head",
    required: true,
    options: [
      { value: "AVAILABLE", label: "Disponible" },
      { value: "RESERVED", label: "Reservado" },
      { value: "SOLD", label: "Vendido" },
      { value: "OPORTUNIDAD", label: "Oportunidad" },
    ],
  },
  {
    key: "show",
    label: "Visible en el sitio",
    kind: "yesno",
    section: "head",
    hint: "Si lo apagás, el auto solo se ve acá adentro.",
  },

  // Las cuatro fichas grandes debajo del precio
  { key: "year", label: "Año", kind: "number", section: "specs", required: true, placeholder: "2021" },
  { key: "kilometers", label: "Kilómetros", kind: "number", section: "specs", required: true, suffix: "km" },
  { key: "gearbox", label: "Caja", kind: "chips", section: "specs", required: true, options: GEARBOXES },
  { key: "gas", label: "Combustible", kind: "chips", section: "specs", required: true, options: FUELS },

  // Datos principales
  { key: "condition", label: "Condición", kind: "chips", section: "main", required: true, options: CONDITIONS, hint: "En un 0 km no se piden el historial ni el desgaste." },
  { key: "brand", label: "Marca", kind: "select", section: "main", required: true, options: carBrands.map((b) => ({ value: b, label: b })) },
  { key: "modelName", label: "Modelo", kind: "text", section: "main", required: true, placeholder: "Por ejemplo Corolla Cross", hint: "Solo el modelo. La versión va en el dato siguiente." },
  { key: "version", label: "Versión", kind: "text", section: "main", placeholder: "Por ejemplo XEI 2.0 CVT", hint: "Como figura en el manual o en la cédula. Mercado Libre la pide para publicar." },
  { key: "color", label: "Color", kind: "select", section: "main", options: COLORS },
  // Las opciones de sucursal se cargan desde la API cuando abre el editor (ver VehicleEditor).
  { key: "branchID", label: "Sucursal", kind: "select", section: "main", options: [] },
  { key: "acceptsTradeIn", label: "Acepta usado", kind: "yesno", section: "main", hint: "Si se toma otro auto en parte de pago." },
  { key: "financing", label: "Se financia", kind: "yesno", section: "main" },
  { key: "downPayment", label: "Anticipo mínimo", kind: "number", section: "main", hint: "En la misma moneda que el precio.", when: (d) => !!d.financing },

  // Ficha tecnica
  { key: "motor", label: "Motor", kind: "text", section: "tech", required: true, placeholder: "Por ejemplo 2.0 16v" },
  { key: "type", label: "Carrocería", kind: "chips", section: "tech", options: TYPES },
  { key: "doors", label: "Puertas", kind: "chips", section: "tech", options: DOORS },
  { key: "drive", label: "Tracción", kind: "chips", section: "tech", options: DRIVES },

  // Historial y papeles
  { key: "ownerNumber", label: "Dueños anteriores", kind: "number", section: "history", when: isUsed },
  { key: "hasVTV", label: "VTV", kind: "yesno", section: "history", when: isUsed },
  { key: "vtvExpires", label: "VTV hasta", kind: "month", section: "history", when: (d) => isUsed(d) && !!d.hasVTV },
  { key: "serviceDate", label: "Último service", kind: "month", section: "history", when: isUsed },
  { key: "serviceKm", label: "Km del service", kind: "number", section: "history", suffix: "km", when: isUsed },
  { key: "timingBelt", label: "Cambio de correa", kind: "number", section: "history", suffix: "km", hint: "A los cuántos kilómetros se cambió la distribución.", when: isUsed },

  // Estado de la unidad
  { key: "generalCondition", label: "Estado general", kind: "chips", section: "state", options: GENERAL_CONDITIONS, when: isUsed },
  { key: "tireConditionFront", label: "Neumáticos delanteros", kind: "percent", section: "state", suffix: "%", when: isUsed },
  { key: "tireConditionBack", label: "Neumáticos traseros", kind: "percent", section: "state", suffix: "%", when: isUsed },
  { key: "batteryDate", label: "Batería nueva en", kind: "month", section: "state", when: isUsed },
  { key: "paintDetails", label: "Detalles de carrocería", kind: "longtext", section: "state", placeholder: "Golpes, rayones, retoques de pintura", when: isUsed },

  // Interno, no sale en el sitio ni en Mercado Libre
  { key: "licensePlate", label: "Patente", kind: "text", section: "internal", placeholder: "Por ejemplo AB123CD" },
  { key: "vinLast6", label: "Chasis, últimos 6", kind: "text", section: "internal", placeholder: "Por ejemplo 012345" },
  { key: "internalNotes", label: "Notas internas", kind: "longtext", section: "internal", placeholder: "Lo que tiene que saber el equipo: a quién se le compró, qué falta arreglar" },

  // Texto libre al final de la ficha
  { key: "description", label: "Descripción", kind: "longtext", section: "about", placeholder: "Lo que no entra en los datos: historial, extras, por qué conviene" },
];

export const FIELD_BY_KEY: Record<string, Field> = Object.fromEntries(FIELDS.map((f) => [f.key, f]));

// Valores con los que arranca un alta. show en false hace que el auto recien cargado no
// aparezca en el sitio hasta que alguien lo prenda a proposito.
export const EMPTY_VEHICLE: VehicleData = {
  name: "",
  brand: "",
  modelName: "",
  version: "",
  condition: "USED",
  color: "",
  year: "",
  kilometers: "",
  motor: "",
  type: "",
  price: "",
  currency: "ARS",
  status: "AVAILABLE",
  gearbox: "",
  gas: "",
  doors: "",
  drive: "",
  branchID: "",
  show: false,
  description: "",
  generalCondition: "",
  serviceKm: "",
  serviceDate: "",
  ownerNumber: "",
  timingBelt: "",
  tireConditionFront: "",
  tireConditionBack: "",
  batteryDate: "",
  hasVTV: false,
  vtvExpires: "",
  paintDetails: "",
  acceptsTradeIn: true,
  financing: true,
  downPayment: "",
  equipment: [],
  extras: [],
  licensePlate: "",
  vinLast6: "",
  internalNotes: "",
};

// Compara un dato con el guardado para saber si cambio. Se compara como texto porque del input llega
// un numero y de la API puede venir el mismo numero como string. Las listas (equipamiento y extras)
// van con JSON, si no una lista con "a,b" y otra con "a" y "b" darian el mismo texto.
export function sameValue(a: unknown, b: unknown) {
  if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a ?? []) === JSON.stringify(b ?? []);
  return String(a ?? "") === String(b ?? "");
}

// Dice si un dato esta vacio. Ojo que 0 cuenta como cargado (por ejemplo 0 km en un 0km)
// y false tambien (VTV en No es un dato valido, no algo que falte).
export function isEmpty(v: unknown) {
  return v === undefined || v === null || v === "" || (typeof v === "number" && Number.isNaN(v));
}

// Los datos que se ven segun el estado actual (saca los que tienen when y no aplican).
export function visibleFields(d: VehicleData) {
  return FIELDS.filter((f) => !f.when || f.when(d));
}

// Obligatorios que todavia estan vacios, en el orden de la ficha. Es lo que recorre
// "Completar en orden" y lo que cuenta el "Para guardar faltan N".
export function missingRequired(d: VehicleData) {
  return visibleFields(d).filter((f) => f.required && isEmpty(d[f.key]));
}

// Numero con puntos de miles al estilo argentino. Por ejemplo 53500000 da "53.500.000".
export function fmtNumber(v: unknown) {
  if (isEmpty(v)) return "";
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString("es-AR") : String(v);
}

// Saca todo lo que no sea digito y devuelve el numero, o "" si no quedo nada.
// Por ejemplo "53.500.000" da 53500000 y "abc" da "". Se usa para leer lo que tipean en los campos numericos.
export function parseNumber(s: string): number | "" {
  const digits = s.replace(/\D/g, "");
  return digits ? Number(digits) : "";
}

// Texto que se muestra en la ficha para un dato, ya traducido. Por ejemplo gearbox AUTOMATIC
// da "Automática", kilometers 2000 da "2.000 km" y hasVTV true da "Sí".
export function displayValue(f: Field, d: VehicleData): string {
  const v = d[f.key];
  if (f.kind === "price") return isEmpty(d.price) ? "" : `${d.currency || "ARS"} ${fmtNumber(d.price)}`;
  if (f.kind === "yesno") return v ? "Sí" : "No";
  if (isEmpty(v)) return "";
  if (f.kind === "chips" || f.kind === "select") return labelOf(f.options || [], v);
  if (f.kind === "month") return formatMonth(String(v)) + (f.key === "vtvExpires" && isPastMonth(String(v)) ? " (vencida)" : "");
  if (f.kind === "number") {
    // El año no lleva puntos: 2025 tiene que verse 2025 y no 2.025.
    const n = f.key === "year" ? String(v) : fmtNumber(v);
    return f.suffix ? `${n} ${f.suffix}` : n;
  }
  if (f.kind === "percent") return `${v}%`;
  return String(v);
}

// Nombre automatico de la publicacion. Por ejemplo Toyota, Corolla y XEI 2.0 CVT dan
// "Toyota Corolla XEI 2.0 CVT". La version suele traer el motor, por eso el motor se usa solo
// mientras no hay version: si fueran los dos quedaria "XEI 2.0 CVT 2.0 16v".
// Se saltean los vacios para que no queden espacios dobles.
export function autoName(d: VehicleData) {
  return [d.brand, d.modelName, isEmpty(d.version) ? d.motor : d.version].filter((x) => !isEmpty(x)).join(" ").trim();
}

// Arma lo que se manda a la API. Los numeros viajan como numero (el modelo los tipa asi)
// y los vacios opcionales se mandan como null, porque un "" en un campo Number de mongoose
// tira error de cast y no guarda nada.
export function toPayload(d: VehicleData) {
  const out: VehicleData = { ...d };
  ["year", "kilometers", "price", "ownerNumber", "timingBelt", "tireConditionFront", "tireConditionBack", "serviceKm", "downPayment"].forEach((k) => {
    out[k] = isEmpty(out[k]) ? null : Number(out[k]);
  });
  delete out._id;
  delete out.createdAt;
  delete out.updatedAt;
  return out;
}

// Toma lo que devuelve GET /api/cars/[uuid] y lo deja con todas las claves que usa el editor,
// asi un auto viejo al que le falta, por ejemplo, drive no rompe la comparacion de cambios.
export function fromApi(car: VehicleData): VehicleData {
  const d: VehicleData = { ...EMPTY_VEHICLE };
  Object.keys(car || {}).forEach((k) => {
    d[k] = car[k] === null ? "" : car[k];
  });
  // Los autos de antes de este campo no dicen si son nuevos o usados: se deduce de los kilometros.
  if (!car?.condition) d.condition = car?.kilometers === 0 ? "NEW" : "USED";
  return d;
}

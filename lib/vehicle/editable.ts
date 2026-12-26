import { cleanEquipment } from "./equipment";

// Datos del vehiculo que se pueden escribir desde el editor. La API copia solo estos y descarta lo
// demas. La portada (imagePath) queda afuera a proposito: tiene sus propias rutas, y si viajara
// aca, guardar la ficha volveria a poner la portada que habia cuando se abrio la pantalla.
const EDITABLE = [
  "name", "brand", "modelName", "version", "year", "condition", "kilometers",
  "motor", "type", "doors", "gas", "gearbox", "drive", "color",
  "price", "currency", "status", "show", "branchID", "acceptsTradeIn", "financing", "downPayment",
  "ownerNumber", "hasVTV", "vtvExpires", "serviceKm", "serviceDate", "timingBelt", "batteryDate",
  "generalCondition", "tireConditionFront", "tireConditionBack", "paintDetails",
  "equipment", "extras",
  "licensePlate", "vinLast6", "internalNotes",
  "description",
] as const;

// Patentes y chasis van en mayuscula y sin espacios ni guiones, asi "ab 123 cd" y "AB-123-CD"
// quedan iguales y despues se pueden comparar con los avisos de Mercado Libre.
const plain = (v: unknown) => String(v ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// Arma lo que se guarda en la base a partir de lo que mando el editor.
// Los datos que no vinieron en el pedido no se tocan.
export function pickEditable(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const key of EDITABLE) if (body[key] !== undefined) out[key] = body[key];
  if ("equipment" in out) out.equipment = cleanEquipment(out.equipment);
  if ("extras" in out) {
    const texts = Array.isArray(out.extras) ? out.extras.map((e) => String(e).trim()).filter(Boolean) : [];
    out.extras = [...new Set(texts)];
  }
  if ("licensePlate" in out) out.licensePlate = plain(out.licensePlate);
  // Si pegan el numero de chasis entero, quedan solo los ultimos seis.
  if ("vinLast6" in out) out.vinLast6 = plain(out.vinLast6).slice(-6);
  return out;
}

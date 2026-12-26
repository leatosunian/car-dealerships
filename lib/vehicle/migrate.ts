import { cleanEquipment, findEquipment, normalize } from "./equipment";
import { parseMonth } from "./month";
import { GENERAL_CONDITIONS } from "./options";

// Pasa un auto del formato viejo al nuevo. No toca la base: recibe el auto y sus items de confort
// y seguridad, y devuelve solo los campos que habria que escribir. Lo usa scripts/migrate-vehicles.ts.
// Esta separado del script para poder probarlo sin conectarse a nada.
// Un campo nuevo que ya tiene valor no se pisa, por eso se puede correr dos veces sin problema.

type OldCar = Record<string, any>;
type OldItem = { key: string; value: string };

const filled = (v: unknown) => v !== undefined && v !== null && String(v).trim() !== "";

export function migrateCar(car: OldCar, items: OldItem[] = []): Record<string, unknown> {
  const set: Record<string, unknown> = {};
  // Lo que no se puede convertir se junta aca y termina en las notas internas, asi no se pierde.
  const unclear: string[] = [];

  if (!filled(car.condition)) set.condition = car.kilometers === 0 ? "NEW" : "USED";
  if (car.type === "CABRIO") set.type = "CONVERTIBLE";
  // La cedula llama "sedan 5 puertas" a lo que todos conocen como hatchback, por ejemplo un Fiat Argo.
  if (car.type === "SEDAN5P") set.type = "HATCHBACK";

  if (filled(car.generalCondition) && !GENERAL_CONDITIONS.some((o) => o.value === car.generalCondition)) {
    const option = parseCondition(car.generalCondition);
    set.generalCondition = option ?? "";
    if (!option) unclear.push(`Condición general: ${car.generalCondition}`);
  }

  if (filled(car.VTVExpDate) && !filled(car.vtvExpires)) {
    const month = parseMonth(car.VTVExpDate);
    if (month) set.vtvExpires = month;
    else unclear.push(`VTV hasta: ${car.VTVExpDate}`);
  }

  if (filled(car.battery) && !filled(car.batteryDate)) {
    const month = parseMonth(car.battery);
    if (month) set.batteryDate = month;
    else unclear.push(`Batería: ${car.battery}`);
  }

  if (filled(car.lastestService) && !filled(car.serviceKm) && !filled(car.serviceDate)) {
    const month = parseMonth(car.lastestService);
    const km = parseKm(car.lastestService);
    if (month) set.serviceDate = month;
    else if (km) set.serviceKm = km;
    else unclear.push(`Último service: ${car.lastestService}`);
  }

  if (items.length && !car.equipment?.length && !car.extras?.length) {
    const ids: string[] = [];
    const extras: string[] = [];
    for (const item of items) {
      const answer = normalize(item.value);
      if (answer === "no") continue;
      const found = findEquipment(item.key);
      if (found) ids.push(found.id);
      // Si el valor dice algo mas que un si, se conserva escrito. Por ejemplo "Bluetooth: Sony"
      // marca Bluetooth y ademas queda como extra.
      if (!found || !["si", "x", "ok", "tiene", ""].includes(answer)) {
        extras.push(answer === "si" ? item.key.trim() : `${item.key.trim()}: ${item.value.trim()}`);
      }
    }
    if (ids.length) set.equipment = cleanEquipment(ids);
    if (extras.length) set.extras = [...new Set(extras)];
  }

  // Solo se agregan las lineas que todavia no estan, para que no se repitan al correrlo otra vez.
  const notes = String(car.internalNotes || "");
  const missing = unclear.filter((line) => !notes.includes(line));
  if (missing.length) set.internalNotes = [notes, ...missing].filter(Boolean).join("\n");

  return set;
}

// "Muy buena" da VERY_GOOD. Se busca "muy buen" antes que "buen" porque la primera contiene a la otra.
function parseCondition(text: string) {
  const t = normalize(text);
  if (/detalle/.test(t)) return "WITH_DETAILS";
  if (/excelente|impecable|como nuevo/.test(t)) return "EXCELLENT";
  if (/muy buen/.test(t)) return "VERY_GOOD";
  if (/^buen/.test(t)) return "GOOD";
  return null;
}

// "110.000" y "20000 km" dan el numero. Con menos de 4 cifras, o si parece un año, devuelve null:
// "2025" escrito solo puede ser la fecha del service y no los kilometros.
function parseKm(text: string) {
  const m = text.trim().toLowerCase().match(/^([\d.,\s]+?)\s*(km|kms)?$/);
  if (!m) return null;
  const n = Number(m[1].replace(/\D/g, ""));
  if (n < 1000 || (!m[2] && n >= 1990 && n <= 2100)) return null;
  return n;
}

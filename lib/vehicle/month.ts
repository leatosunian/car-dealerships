// Fechas de mes y año del vehiculo: vencimiento de la VTV, ultimo service y bateria.
// Se guardan como texto "2027-03" y no como Date. Alcanza con el mes, y un Date a medianoche UTC en
// Argentina cae el dia anterior, asi que marzo se veria como febrero. Ademas, escritas asi se
// pueden comparar con < y ordenar como cualquier texto.

export const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Entiende las fechas que se escribian a mano y las pasa al formato nuevo. La usa la migracion.
// Por ejemplo "Mayo 2027", "05/2027" y "20/05/2027" dan "2027-05".
// Si no esta claro devuelve null: "05/27" podria ser mayo de 2027 o el 5 de un mes que no existe.
export function parseMonth(text: string): string | null {
  const t = text.trim().toLowerCase();
  const iso = t.match(/^(\d{4})-(\d{1,2})$/);
  if (iso) return build(iso[1], Number(iso[2]));
  const numeric = t.match(/^(?:\d{1,2}[/.-])?(\d{1,2})[/.-](\d{4})$/);
  if (numeric) return build(numeric[2], Number(numeric[1]));
  const named = t.match(/^([a-z]+)(?:\s+de|\s+del)?[\s/.-]+(\d{4})$/);
  if (named) {
    // Con las tres primeras letras alcanza, asi tambien entra "sep 2026". setiembre va aparte
    // porque es la unica que tiene dos formas de escribirse.
    const i = MONTHS.findIndex((m) => named[1] === "setiembre" ? m === "septiembre" : named[1].length >= 3 && m.startsWith(named[1]));
    return i < 0 ? null : build(named[2], i + 1);
  }
  return null;
}

function build(year: string, month: number) {
  return month >= 1 && month <= 12 ? `${year}-${String(month).padStart(2, "0")}` : null;
}

// Como se lee en pantalla. Por ejemplo "2027-03" da "marzo 2027". Si no tiene el formato
// esperado se muestra tal cual esta.
export function formatMonth(value: string) {
  const m = value.match(/^(\d{4})-(\d{2})$/);
  return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : value;
}

// El mes actual en Argentina, por ejemplo "2026-12". Lleva la zona horaria porque el servidor de
// Netlify corre en UTC y el ultimo dia del mes a la noche ya estaria en el mes siguiente.
export function currentMonth(now = new Date()) {
  // en-CA escribe la fecha como 2026-12-17, y con los primeros 7 caracteres queda el año y el mes.
  return now.toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).slice(0, 7);
}

// Una VTV que vence en marzo sirve hasta el 31, por eso recien esta vencida en abril.
export function isPastMonth(value: string, now = new Date()) {
  return value < currentMonth(now);
}

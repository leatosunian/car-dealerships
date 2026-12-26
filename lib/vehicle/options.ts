// Opciones de los datos del vehiculo que se eligen de una lista. Es el unico lugar donde estan los
// nombres: los usan el editor, el listado de stock, los presupuestos y la web. Antes cada pantalla
// tenia su propia copia, y al sumar una opcion nueva en algunas aparecia vacia.
// value es lo que se guarda en la base y label lo que se muestra.
// mlId es el valor que espera Mercado Libre para ese dato en la categoria de autos (MLA1744).

export type Option = { value: string; label: string; mlId?: string };

export const CONDITIONS: Option[] = [
  { value: "USED", label: "Usado", mlId: "2230581" },
  { value: "NEW", label: "0 km", mlId: "2230284" },
];

export const TYPES: Option[] = [
  { value: "SEDAN", label: "Sedán", mlId: "452758" },
  { value: "HATCHBACK", label: "Hatchback", mlId: "479344" },
  { value: "SUV", label: "SUV", mlId: "452759" },
  { value: "CROSSOVER", label: "Crossover", mlId: "452761" },
  { value: "PICKUP", label: "Pickup", mlId: "452756" },
  { value: "UTILITARY", label: "Utilitario", mlId: "452750" },
  { value: "WAGON", label: "Rural", mlId: "452760" },
  { value: "COUPE", label: "Coupé", mlId: "452749" },
  { value: "CONVERTIBLE", label: "Convertible", mlId: "452748" },
  { value: "VAN", label: "Van", mlId: "452755" },
  { value: "MINIVAN", label: "Monovolumen", mlId: "452752" },
  { value: "OFF_ROAD", label: "Todoterreno", mlId: "452754" },
  { value: "TRUCK", label: "Camión", mlId: "452751" },
];

// Tipos que ya no se pueden elegir pero siguen guardados en presupuestos y leads viejos.
// Estan solo para poder mostrarlos. Por ejemplo un presupuesto hecho sobre un CABRIO dice Convertible.
const OLD_TYPES: Option[] = [
  { value: "CABRIO", label: "Convertible" },
  { value: "SEDAN5P", label: "Hatchback" },
  { value: "CAR", label: "Auto" },
  { value: "BIKE", label: "Moto" },
  { value: "SCOOTER", label: "Scooter" },
  { value: "QUAD", label: "Cuatriciclo" },
  { value: "ATV", label: "ATV" },
  { value: "UTV", label: "UTV" },
  { value: "MOTORHOME", label: "Motorhome" },
];

export const FUELS: Option[] = [
  { value: "NAFTA", label: "Nafta", mlId: "64364" },
  { value: "DIESEL", label: "Diésel", mlId: "60406" },
  { value: "GNC", label: "GNC", mlId: "372596" },
  { value: "NAFTA_GNC", label: "Nafta y GNC", mlId: "372593" },
  { value: "HYBRID", label: "Híbrido", mlId: "61257" },
  { value: "MILD_HYBRID", label: "Híbrido suave", mlId: "50126778" },
  { value: "ELECTRIC", label: "Eléctrico", mlId: "403613" },
];

export const GEARBOXES: Option[] = [
  { value: "MANUAL", label: "Manual", mlId: "370877" },
  { value: "AUTOMATIC", label: "Automática", mlId: "370876" },
  { value: "CVT", label: "Automática CVT", mlId: "77915073" },
  { value: "SEQUENTIAL", label: "Automática secuencial", mlId: "1244809" },
  { value: "SEMI_AUTOMATIC", label: "Semiautomática", mlId: "378323" },
];

// La traccion y las puertas se guardan con estos valores desde la version anterior.
export const DRIVES: Option[] = [
  { value: "Delantera", label: "Delantera", mlId: "493979" },
  { value: "Trasera", label: "Trasera", mlId: "493980" },
  { value: "Integral", label: "Integral", mlId: "493981" },
  { value: "4x2", label: "4x2", mlId: "370879" },
  { value: "4x4", label: "4x4", mlId: "370880" },
];

export const DOORS: Option[] = ["2P", "3P", "4P", "5P"].map((v) => ({ value: v, label: v.replace("P", " puertas") }));

// Mercado Libre tiene 51 colores. Van solo los que se usan para describir un auto.
export const COLORS: Option[] = [
  { value: "BLANCO", label: "Blanco", mlId: "52055" },
  { value: "NEGRO", label: "Negro", mlId: "52049" },
  { value: "GRIS", label: "Gris", mlId: "283165" },
  { value: "GRIS_OSCURO", label: "Gris oscuro", mlId: "52051" },
  { value: "PLATEADO", label: "Plateado", mlId: "52053" },
  { value: "ROJO", label: "Rojo", mlId: "51993" },
  { value: "BORDO", label: "Bordó", mlId: "51998" },
  { value: "AZUL", label: "Azul", mlId: "52028" },
  { value: "AZUL_OSCURO", label: "Azul oscuro", mlId: "52033" },
  { value: "CELESTE", label: "Celeste", mlId: "52021" },
  { value: "VERDE", label: "Verde", mlId: "52014" },
  { value: "VERDE_OSCURO", label: "Verde oscuro", mlId: "52019" },
  { value: "BEIGE", label: "Beige", mlId: "52001" },
  { value: "MARRON", label: "Marrón", mlId: "52005" },
  { value: "DORADO", label: "Dorado", mlId: "283164" },
  { value: "NARANJA", label: "Naranja", mlId: "52000" },
  { value: "AMARILLO", label: "Amarillo", mlId: "52007" },
  { value: "VIOLETA", label: "Violeta", mlId: "52035" },
];

export const GENERAL_CONDITIONS: Option[] = [
  { value: "EXCELLENT", label: "Excelente" },
  { value: "VERY_GOOD", label: "Muy bueno" },
  { value: "GOOD", label: "Bueno" },
  { value: "WITH_DETAILS", label: "Con detalles" },
];

// Nombre para mostrar de un valor guardado. Si no esta en la lista devuelve el valor tal cual,
// asi un dato viejo se ve raro pero no desaparece. Por ejemplo con FUELS, HYBRID da "Híbrido".
export function labelOf(options: Option[], value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  return options.find((o) => o.value === value)?.label ?? String(value);
}

// Igual que labelOf pero para la carroceria, que ademas tiene que entender los tipos viejos.
export const typeLabel = (value: unknown) => labelOf([...TYPES, ...OLD_TYPES], value);

// Opciones de tipo para el vehiculo que entrega un lead. Ademas de las carrocerias va Moto, porque
// alguien puede dejar una en parte de pago. Si el lead ya tenia otro tipo viejo tambien se suma, si no
// el select lo mostraria vacio. Por ejemplo uno cargado como QUAD sigue diciendo Cuatriciclo.
export function typeOptions(current?: string): Option[] {
  return [...TYPES, ...OLD_TYPES.filter((o) => o.value === "BIKE" || o.value === current)];
}

// Junta las cajas en dos o tres familias para el filtro de la web. Quien busca una automatica
// quiere ver tambien las CVT, por eso las dos dan "Automática".
export function gearboxFamily(value: unknown) {
  const label = labelOf(GEARBOXES, value);
  return label.startsWith("Automática") ? "Automática" : label;
}

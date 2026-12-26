// Equipamiento que se puede marcar en un auto. Lo usan el panel del editor, la ficha publica
// y la migracion de los datos viejos. En la fase 4 tambien va a armar el aviso de Mercado Libre.
// El id es el mismo atributo que usa ML en la categoria de autos (MLA1744), por eso esta en ingles:
// asi al publicar no hay que traducir nada.
// aliases: otras formas de escribirlo. Las usan el buscador del panel y la migracion, por ejemplo
// "camara trasera" encuentra WITH_BACKUP_CAMERA. Van en minuscula y sin tildes.

export type EquipmentGroup = "Seguridad" | "Confort" | "Multimedia" | "Exterior";
export type EquipmentItem = { id: string; label: string; group: EquipmentGroup; aliases?: string[] };

export const EQUIPMENT_GROUPS: EquipmentGroup[] = ["Seguridad", "Confort", "Multimedia", "Exterior"];

export const EQUIPMENT: EquipmentItem[] = [
  { id: "HAS_ABS_BRAKES", label: "Frenos ABS", group: "Seguridad", aliases: ["abs"] },
  { id: "HAS_STABILITY_CONTROL", label: "Control de estabilidad", group: "Seguridad", aliases: ["esp", "esc"] },
  { id: "HAS_ASR_TRACTION", label: "Control de tracción", group: "Seguridad", aliases: ["asr", "traccion asr"] },
  { id: "HAS_DRIVER_AIRBAG", label: "Airbag conductor", group: "Seguridad" },
  { id: "HAS_PASSENGER_AIRBAG", label: "Airbag conductor y acompañante", group: "Seguridad", aliases: ["doble airbag", "airbags frontales", "airbag frontales"] },
  { id: "HAS_SIDE_IMPACT_AIRBAG", label: "Airbags laterales", group: "Seguridad", aliases: ["airbag laterales", "airbag lateral"] },
  { id: "HAS_CURTAIN_AIRBAG", label: "Airbags de cortina", group: "Seguridad", aliases: ["airbag de cortina", "airbag cortina"] },
  { id: "HAS_ISOFIX", label: "ISOFIX", group: "Seguridad", aliases: ["sistema isofix", "anclaje isofix"] },
  { id: "HAS_ALARM", label: "Alarma", group: "Seguridad" },
  { id: "HAS_BLIND_SIDE_ZONE_ALERT", label: "Aviso de punto ciego", group: "Seguridad", aliases: ["punto ciego", "sensor de punto ciego"] },
  { id: "WITH_LANE_CHANGING_SENSOR", label: "Aviso de cambio de carril", group: "Seguridad", aliases: ["sensor de cambio de carril", "mantenimiento de carril"] },
  { id: "HAS_FOG_LIGHT", label: "Faros antiniebla", group: "Seguridad", aliases: ["antiniebla", "antinieblas", "faros antinieblas"] },

  { id: "HAS_AIR_CONDITIONING", label: "Aire acondicionado", group: "Confort", aliases: ["aire", "aa", "a c"] },
  { id: "HAS_CLIMATE_CONTROL", label: "Climatizador", group: "Confort", aliases: ["climatizador automatico", "clima"] },
  { id: "HAS_POWER_WINDOWS", label: "Levantavidrios eléctricos", group: "Confort", aliases: ["levanta cristales", "levantacristales", "cristales electricos", "vidrios electricos"] },
  { id: "HAS_CENTRAL_POWER_DOOR_LOCKS", label: "Cierre centralizado", group: "Confort" },
  { id: "HAS_CRUISE_CONTROL", label: "Control crucero", group: "Confort", aliases: ["velocidad crucero", "control de velocidad crucero", "crucero"] },
  { id: "HAS_PARKING_SENSOR", label: "Sensor de estacionamiento", group: "Confort", aliases: ["sensores de estacionamiento", "sensor estacionamiento"] },
  { id: "WITH_BACKUP_CAMERA", label: "Cámara de retroceso", group: "Confort", aliases: ["camara trasera", "camara de reversa", "camara"] },
  { id: "HAS_RAIN_SENSOR", label: "Sensor de lluvia", group: "Confort" },
  { id: "HAS_LIGHT_SENSOR", label: "Sensor de luz", group: "Confort", aliases: ["encendido automatico de luces"] },
  { id: "HAS_SLIDING_ROOF", label: "Techo solar", group: "Confort", aliases: ["techo corredizo"] },
  { id: "WITH_PANORAMIC_SOLAR_ROOF", label: "Techo panorámico", group: "Confort", aliases: ["techo solar panoramico"] },
  { id: "HAS_ELECTRIC_SEATS", label: "Asientos eléctricos", group: "Confort", aliases: ["butacas electricas"] },
  { id: "HAS_HEATED_FRONT_SEATS", label: "Asientos calefaccionados", group: "Confort", aliases: ["butacas calefaccionadas"] },
  { id: "HAS_LEATHER_UPHOLSTERY", label: "Tapizado de cuero", group: "Confort", aliases: ["cuero", "asientos de cuero"] },
  { id: "HAS_SEMI_LEATHER_UPHOLSTERY", label: "Tapizado de semicuero", group: "Confort", aliases: ["semicuero", "ecocuero"] },
  { id: "HAS_FABRIC_UPHOLSTERY", label: "Tapizado de tela", group: "Confort", aliases: ["tela"] },

  { id: "HAS_BLUETOOTH", label: "Bluetooth", group: "Multimedia" },
  { id: "HAS_USB", label: "USB", group: "Multimedia", aliases: ["entrada usb", "puerto usb"] },
  { id: "HAS_APPLE_CARPLAY", label: "Apple CarPlay", group: "Multimedia", aliases: ["carplay", "car play"] },
  { id: "HAS_ANDROID_AUTO", label: "Android Auto", group: "Multimedia" },
  { id: "WITH_TOUCH_SCREEN_LCD", label: "Pantalla táctil", group: "Multimedia", aliases: ["pantalla", "touch", "pantalla touch"] },
  { id: "HAS_GPS", label: "GPS", group: "Multimedia", aliases: ["navegador"] },
  { id: "HAS_ONBOARD_COMPUTER", label: "Computadora de a bordo", group: "Multimedia", aliases: ["computadora de abordo", "computadora"] },
  { id: "HAS_STEERING_WHEEL_CONTROL", label: "Comandos en el volante", group: "Multimedia", aliases: ["comando al volante", "volante multifuncion"] },

  { id: "HAS_ALLOY_WHEELS", label: "Llantas de aleación", group: "Exterior", aliases: ["llantas", "aleacion"] },
  { id: "WITH_LED_HEADLIGHTS", label: "Faros LED", group: "Exterior", aliases: ["faros delanteros led", "led"] },
  { id: "WITH_DAYTIME_LED_LIGHTS", label: "Luces diurnas LED", group: "Exterior", aliases: ["luces diurnas", "drl"] },
  { id: "HAS_LUGGAGE_ROOF_RACK", label: "Portaequipaje de techo", group: "Exterior", aliases: ["portaequipaje", "barras de techo"] },
  { id: "WITH_BED_COVER", label: "Tapa de caja", group: "Exterior", aliases: ["lona", "cobertor de caja"] },
  { id: "WITH_NERF_BARS", label: "Estribos", group: "Exterior" },
];

// Deja un texto listo para comparar: minuscula, sin tildes y sin signos.
// Por ejemplo "Cámara  de Retroceso." da "camara de retroceso".
export function normalize(text: string) {
  return text
    .normalize("NFD")
    // Despues de NFD cada tilde queda como un caracter suelto al lado de la letra, y este rango las borra.
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Busca el item que se llama exactamente asi, por nombre o por alias. No alcanza con que se
// parezca: "Airbags" solo no dice cuales son, y es mejor dejarlo como extra que adivinar.
export function findEquipment(text: string) {
  const t = normalize(text);
  return EQUIPMENT.find((e) => normalize(e.label) === t || e.aliases?.includes(t));
}

// Filtro del buscador del panel. Aca si alcanza con una parte, por ejemplo "cam" da la camara
// de retroceso y "cuero" da los dos tapizados que llevan esa palabra.
export function matchesSearch(item: EquipmentItem, query: string) {
  const q = normalize(query);
  return !q || normalize(item.label).includes(q) || !!item.aliases?.some((a) => a.includes(q));
}

// Deja solo ids que existen, sin repetir y en el orden del catalogo. Ordenarlos siempre igual hace
// que marcar y desmarcar un item no cuente como un cambio sin guardar.
export function cleanEquipment(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  return EQUIPMENT.filter((e) => ids.includes(e.id)).map((e) => e.id);
}

// Agrupa los ids de un auto para mostrarlos. Los grupos sin nada no aparecen, y los extras
// van al final en su propio grupo. Lo usan la ficha publica y la vista previa del editor.
export function groupEquipment(ids: unknown, extras: unknown): { title: string; items: string[] }[] {
  const marked = Array.isArray(ids) ? ids : [];
  const groups: { title: string; items: string[] }[] = EQUIPMENT_GROUPS.map((group) => ({
    title: group,
    items: EQUIPMENT.filter((e) => e.group === group && marked.includes(e.id)).map((e) => e.label),
  }));
  groups.push({ title: "Además", items: Array.isArray(extras) ? extras.map(String) : [] });
  return groups.filter((g) => g.items.length > 0);
}

import connectDB from "@/lib/db";
import CarModel from "@/app/models/car";
import CarImageModel from "@/app/models/carimage";
import { formatKm, formatPrice, type PublicCar } from "@/lib/car-format";
import { groupEquipment } from "@/lib/vehicle/equipment";
import { formatMonth, isPastMonth } from "@/lib/vehicle/month";
import { COLORS, FUELS, GEARBOXES, GENERAL_CONDITIONS, labelOf, typeLabel } from "@/lib/vehicle/options";

export { formatKm, formatPrice };
export type { PublicCar };

export type CarDetail = PublicCar & {
  description: string;
  gallery: string[];
  equipment: { title: string; items: string[] }[];
  review: { label: string; value: string }[];
};

// Arma lo que ve el cliente. Los campos se copian de a uno a proposito: asi la patente, el chasis y
// las notas internas no pueden llegar a la web por descuido si mañana se agrega algo al modelo.
function toPublic(doc: any): PublicCar {
  const type = String(doc.type || "");
  return {
    uuid: doc.uuid,
    name: String(doc.name || `${doc.brand} ${doc.modelName}`).trim(),
    brand: doc.brand,
    model: String(doc.modelName || "").trim(),
    year: doc.year,
    km: doc.kilometers ?? 0,
    price: doc.price,
    currency: doc.currency === "USD" ? "USD" : "ARS",
    priceLabel: formatPrice(doc.price, doc.currency),
    type,
    body: typeLabel(type) || "Otro",
    // Los autos sin migrar no tienen condition, y ahi se deduce de los kilometros.
    cond: (doc.condition ? doc.condition === "NEW" : doc.kilometers === 0) ? "0 km" : "Usado",
    gearbox: labelOf(GEARBOXES, doc.gearbox),
    fuel: labelOf(FUELS, doc.gas),
    doors: doc.doors || "",
    motor: doc.motor || "",
    drive: doc.drive || "",
    status: doc.status || "AVAILABLE",
    img: doc.imagePath || "",
    createdAt: doc.createdAt ? new Date(doc.createdAt).getTime() : 0,
    color: labelOf(COLORS, doc.color),
    version: String(doc.version || "").trim(),
    // lean() devuelve lo que hay en la base sin los valores por defecto del modelo, por eso se
    // compara con false: en un auto viejo el campo no existe y vale como si.
    acceptsTradeIn: doc.acceptsTradeIn !== false,
    financing: doc.financing !== false,
    downPaymentLabel: doc.financing !== false && doc.downPayment ? formatPrice(doc.downPayment, doc.currency) : "",
  };
}

const visible = { show: { $ne: false }, status: { $ne: "SOLD" } };

export async function getPublicCars(limit?: number): Promise<PublicCar[]> {
  try {
    await connectDB();
    const query = CarModel.find(visible).sort({ createdAt: -1 }).lean();
    if (limit) query.limit(limit);
    const docs = await query;
    return docs.map(toPublic);
  } catch (error) {
    console.error("ERROR_GET_PUBLIC_CARS", error);
    return [];
  }
}

export async function getCarDetail(uuid: string): Promise<CarDetail | null> {
  try {
    await connectDB();
    const doc: any = await CarModel.findOne({ uuid, ...visible }).lean();
    if (!doc) return null;
    // El mismo orden que muestra el gestor de fotos del panel (GET /api/gallery/[uuid]).
    const images = await CarImageModel.find({ carID: uuid }).sort({ order: 1, createdAt: -1 }).lean();
    const car = toPublic(doc);
    const gallery = [car.img, ...images.map((i: any) => i.path)].filter(Boolean);

    const review: { label: string; value: string }[] = [];
    const add = (label: string, value: unknown, suffix = "") => {
      if (value !== null && value !== undefined && value !== "") review.push({ label, value: `${value}${suffix}` });
    };
    // Un 0 km no tiene historial ni desgaste. Puede tener algo guardado si antes figuraba como usado.
    if (car.cond === "Usado") {
      add("Estado general", labelOf(GENERAL_CONDITIONS, doc.generalCondition));
      const service = [doc.serviceKm ? formatKm(doc.serviceKm) : "", doc.serviceDate ? formatMonth(doc.serviceDate) : ""];
      add("Último service", service.filter(Boolean).join(" · "));
      if (doc.hasVTV) add("VTV", vtvText(doc.vtvExpires));
      add("Dueños anteriores", doc.ownerNumber);
      add("Distribución (cambio a los)", doc.timingBelt ? formatKm(doc.timingBelt) : null);
      add("Neumáticos delanteros", doc.tireConditionFront, "% de vida útil");
      add("Neumáticos traseros", doc.tireConditionBack, "% de vida útil");
      add("Batería", doc.batteryDate ? `Nueva en ${formatMonth(doc.batteryDate)}` : null);
      add("Pintura", doc.paintDetails);
    }

    return {
      ...car,
      description: String(doc.description || "").trim(),
      gallery: Array.from(new Set(gallery)),
      equipment: groupEquipment(doc.equipment, doc.extras),
      review,
    };
  } catch (error) {
    console.error("ERROR_GET_CAR_DETAIL", error);
    return null;
  }
}

// Texto de la VTV en la ficha. Si ya vencio se dice, porque poner "Vigente" seria mentirle al cliente.
// Por ejemplo "2027-03" da "Vigente hasta marzo 2027".
function vtvText(expires?: string) {
  if (!expires) return "Vigente";
  return isPastMonth(expires) ? `Venció en ${formatMonth(expires)}` : `Vigente hasta ${formatMonth(expires)}`;
}

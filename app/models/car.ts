import { Document, model, Schema, models, deleteModel } from "mongoose";

export interface ICar extends Document {
  name: string;
  year: number;
  kilometers: number;
  motor: string;
  // type, gas, gearbox, drive, color, condition y generalCondition guardan el value de las
  // listas de lib/vehicle/options.ts. Los nombres para mostrar tambien salen de ahi.
  type: string;
  price: number;
  currency: "ARS" | "USD";
  brand: string;
  modelName: string;
  // La version comercial, por ejemplo "XEI 2.0". Mercado Libre la exige para publicar.
  version?: string;
  condition?: "NEW" | "USED";
  color?: string;
  status: "RESERVED" | "SOLD" | "AVAILABLE" | "OPORTUNIDAD";
  gearbox: string;
  doors: string;
  gas: string;
  show: boolean;
  description: string;
  uuid: string;
  imagePath?: string;
  imagePublicID?: string;
  branchID?: string;
  branchAddress?: string;
  createdAt?: Date | undefined;
  generalCondition: string;
  // Las fechas de mes y año son texto "2027-03". El por que esta en lib/vehicle/month.ts.
  serviceKm?: number;
  serviceDate?: string;
  vtvExpires?: string;
  hasVTV: boolean;
  ownerNumber: number;
  timingBelt: number;
  tireConditionBack: number;
  tireConditionFront: number;
  drive: string;
  batteryDate?: string;
  paintDetails: string;
  // Ids del catalogo de lib/vehicle/equipment.ts, y en extras lo que no esta en el catalogo.
  equipment: string[];
  extras: string[];
  acceptsTradeIn?: boolean;
  financing?: boolean;
  // Anticipo minimo para financiar, en la misma moneda que el precio.
  downPayment?: number;
  // Datos internos. Nunca van a la web: lib/cars.ts elige uno por uno los que si salen.
  licensePlate?: string;
  vinLast6?: string;
  internalNotes?: string;
}

const carSchema: Schema = new Schema<ICar>(
  {
    uuid: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    imagePath: {
      type: String,
      required: false,
      default: "",
      value: "",
    },
    imagePublicID: {
      type: String,
      required: false,
      default: "",
      value: "",
    },
    year: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      required: false,
      default: "",
    },
    kilometers: {
      type: Number,
      required: true,
    },
    motor: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      required: false,
    },
    price: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
    },
    brand: {
      type: String,
      required: true,
    },
    modelName: {
      type: String,
      required: true,
    },
    version: {
      type: String,
      required: false,
    },
    condition: {
      type: String,
      required: false,
    },
    color: {
      type: String,
      required: false,
    },
    status: {
      type: String,
      required: false,
      default: "AVAILABLE",
    },
    gearbox: {
      type: String,
      required: true,
    },
    doors: {
      type: String,
      required: false,
    },
    gas: {
      type: String,
      required: true,
    },
    show: {
      type: Boolean,
      required: false,
    },
    branchID: {
      type: String,
      required: false,
    },
    branchAddress: {
      type: String,
      required: false,
    },
    generalCondition: {
      type: String,
      required: false,
    },
    serviceKm: {
      type: Number,
      required: false,
    },
    serviceDate: {
      type: String,
      required: false,
    },
    vtvExpires: {
      type: String,
      required: false,
    },
    hasVTV: {
      type: Boolean,
      required: false,
    },
    ownerNumber: {
      type: Number,
      required: false,
    },
    timingBelt: {
      type: Number,
      required: false,
    },
    tireConditionFront: {
      type: Number,
      required: false,
    },
    tireConditionBack: {
      type: Number,
      required: false,
    },
    drive: {
      type: String,
      required: false,
    },
    batteryDate: {
      type: String,
      required: false,
    },
    paintDetails: {
      type: String,
      required: false,
    },
    equipment: {
      type: [String],
      default: [],
    },
    extras: {
      type: [String],
      default: [],
    },
    acceptsTradeIn: {
      type: Boolean,
      required: false,
      default: true,
    },
    financing: {
      type: Boolean,
      required: false,
      default: true,
    },
    downPayment: {
      type: Number,
      required: false,
    },
    licensePlate: {
      type: String,
      required: false,
    },
    vinLast6: {
      type: String,
      required: false,
    },
    internalNotes: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Mismo truco que en carimage.ts: en desarrollo el modelo queda guardado entre recargas, y uno
// viejo descartaria los campos nuevos sin avisar. Si no conoce equipment, se vuelve a crear.
if (models.cars && !models.cars.schema.path("equipment")) {
  deleteModel("cars");
}
const CarModel = models.cars || model("cars", carSchema);

export default CarModel;

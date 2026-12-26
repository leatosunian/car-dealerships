// Datos inventados para la demo: sucursales, autos, leads, tareas y consultas de la web.
// Los carga scripts/seed-demo.ts. Estan aparte para poder cambiar un precio o sumar un auto sin
// tocar la parte que escribe en la base.
// Las fechas no son fijas: se calculan desde el dia en que se corre el script, asi una demo
// cargada dentro de seis meses no muestra todas las VTV vencidas ni tareas de hace medio año.
import { currentMonth } from "../lib/vehicle/month";

const DAY = 24 * 60 * 60 * 1000;

// Una fecha a tantos dias de hoy. Con numeros negativos va para atras, por ejemplo -2 es anteayer.
export function daysFromNow(days: number) {
  return new Date(Date.now() + days * DAY);
}

// Un mes a tantos meses de este, en el formato que guarda el auto. Por ejemplo en diciembre de
// 2026, 3 da "2027-03" y -2 da "2026-10".
export function monthsFromNow(months: number) {
  const [year, month] = currentMonth().split("-").map(Number);
  // Se cuenta todo en meses desde el año 0 para que el cambio de año salga solo. El menos 1 es
  // porque los meses arrancan en 1 y la cuenta necesita que enero sea 0.
  const total = year * 12 + (month - 1) + months;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

const thisYear = Number(currentMonth().slice(0, 4));

export const branches = [
  { branchName: "Zona Norte", address: "Av. del Libertador 2450", city: "Vicente López", state: "Buenos Aires" },
  { branchName: "CABA", address: "Av. Juan B. Justo 1830", city: "Palermo", state: "CABA" },
  { branchName: "Zona Oeste", address: "Av. Rivadavia 17200", city: "Morón", state: "Buenos Aires" },
];

export type DemoCar = {
  uuid: string;
  // Nombre de la sucursal. El script lo cambia por el _id que le puso Mongo al crearla.
  branch: string;
  // Hace cuantos dias se cargo. La web muestra primero los mas nuevos.
  age: number;
  // La primera es la portada y las demas van a la galeria en este orden.
  photos: string[];
  // Los campos del auto, con los mismos nombres que usa el editor.
  data: Record<string, unknown>;
};

// Lo que tiene casi cualquier auto actual. Se suma al equipamiento propio de cada uno.
const BASIC = [
  "HAS_ABS_BRAKES", "HAS_PASSENGER_AIRBAG", "HAS_AIR_CONDITIONING", "HAS_POWER_WINDOWS",
  "HAS_CENTRAL_POWER_DOOR_LOCKS", "HAS_BLUETOOTH", "HAS_USB", "HAS_STEERING_WHEEL_CONTROL", "HAS_ALLOY_WHEELS",
];

// Los que se ven en la web son los siete que tienen foto. Los otros cinco estan vendidos u ocultos
// y aparecen solo en el panel, que asi muestra un stock en movimiento y no todo publicado.
export const cars: DemoCar[] = [
  {
    uuid: "demo-tiguan-allspace",
    branch: "Zona Norte",
    age: 1,
    photos: ["/images/hero-tiguan.jpg"],
    data: {
      name: "Volkswagen Tiguan Allspace R-Line", brand: "Volkswagen", modelName: "Tiguan Allspace", version: "350 TSI R-Line",
      year: thisYear, condition: "NEW", kilometers: 0, motor: "2.0 TSI 230 cv", type: "SUV", doors: "5P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "Integral", color: "GRIS_OSCURO", price: 64900, currency: "USD", status: "AVAILABLE", show: true,
      acceptsTradeIn: true, financing: true, downPayment: 26000,
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ASR_TRACTION", "HAS_SIDE_IMPACT_AIRBAG", "HAS_CURTAIN_AIRBAG", "HAS_ISOFIX", "HAS_BLIND_SIDE_ZONE_ALERT", "WITH_LANE_CHANGING_SENSOR", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "HAS_PARKING_SENSOR", "WITH_BACKUP_CAMERA", "WITH_PANORAMIC_SOLAR_ROOF", "HAS_LEATHER_UPHOLSTERY", "HAS_APPLE_CARPLAY", "HAS_ANDROID_AUTO", "WITH_TOUCH_SCREEN_LCD", "WITH_LED_HEADLIGHTS", "WITH_DAYTIME_LED_LIGHTS", "HAS_LUGGAGE_ROOF_RACK"],
      extras: ["Tercera fila de asientos", "Portón con apertura eléctrica"],
      description: "Siete asientos, tracción integral y techo panorámico. Unidad 0 km con entrega inmediata y garantía oficial de fábrica.",
    },
  },
  {
    uuid: "demo-bmw-530i",
    branch: "CABA",
    age: 4,
    photos: ["/demo/bmw-530i-1.jpg", "/demo/bmw-530i-2.jpg", "/demo/bmw-530i-3.jpg"],
    data: {
      name: "BMW 530i M Sport", brand: "BMW", modelName: "Serie 5", version: "530i M Sport",
      year: 2018, condition: "USED", kilometers: 62000, motor: "2.0 turbo 252 cv", type: "SEDAN", doors: "4P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "Trasera", color: "AZUL_OSCURO", price: 46500, currency: "USD", status: "AVAILABLE", show: true,
      acceptsTradeIn: true, financing: true, downPayment: 20000,
      ownerNumber: 1, hasVTV: true, vtvExpires: monthsFromNow(9), serviceKm: 60000, serviceDate: monthsFromNow(-2), batteryDate: monthsFromNow(-8),
      generalCondition: "EXCELLENT", tireConditionFront: 80, tireConditionBack: 70, paintDetails: "Toda original",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ASR_TRACTION", "HAS_SIDE_IMPACT_AIRBAG", "HAS_CURTAIN_AIRBAG", "HAS_ISOFIX", "HAS_ALARM", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "HAS_PARKING_SENSOR", "WITH_BACKUP_CAMERA", "HAS_RAIN_SENSOR", "HAS_LIGHT_SENSOR", "WITH_PANORAMIC_SOLAR_ROOF", "HAS_ELECTRIC_SEATS", "HAS_HEATED_FRONT_SEATS", "HAS_LEATHER_UPHOLSTERY", "HAS_APPLE_CARPLAY", "WITH_TOUCH_SCREEN_LCD", "HAS_GPS", "HAS_ONBOARD_COMPUTER", "WITH_LED_HEADLIGHTS", "WITH_DAYTIME_LED_LIGHTS"],
      extras: ["Paquete M Sport"],
      licensePlate: "AC000AA", vinLast6: "D00001", internalNotes: "El dueño acepta hasta 45.000 dólares al contado.",
      description: "Único dueño, services al día y paquete M Sport de fábrica. Se entrega con informe de revisión y transferencia incluida.",
    },
  },
  {
    uuid: "demo-sandero-rs",
    branch: "Zona Oeste",
    age: 6,
    photos: ["/demo/sandero-rs-1.jpg", "/demo/sandero-rs-2.jpg"],
    data: {
      name: "Renault Sandero RS", brand: "Renault", modelName: "Sandero", version: "RS 2.0",
      year: 2019, condition: "USED", kilometers: 71000, motor: "2.0 16v 145 cv", type: "HATCHBACK", doors: "5P", gas: "NAFTA",
      gearbox: "MANUAL", drive: "Delantera", color: "BLANCO", price: 19800000, currency: "ARS", status: "OPORTUNIDAD", show: true,
      acceptsTradeIn: true, financing: true, downPayment: 8000000,
      ownerNumber: 2, hasVTV: true, vtvExpires: monthsFromNow(5), serviceKm: 70000, serviceDate: monthsFromNow(-1), timingBelt: 60000,
      generalCondition: "VERY_GOOD", tireConditionFront: 65, tireConditionBack: 75, paintDetails: "Retoque en el paragolpes delantero",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ASR_TRACTION", "HAS_ISOFIX", "HAS_FOG_LIGHT", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "HAS_PARKING_SENSOR", "HAS_FABRIC_UPHOLSTERY", "WITH_TOUCH_SCREEN_LCD", "HAS_ONBOARD_COMPUTER", "WITH_DAYTIME_LED_LIGHTS"],
      extras: ["Frenos a disco en las cuatro ruedas"],
      licensePlate: "AD000BB", vinLast6: "D00002", internalNotes: "Está hace un mes. Se puede bajar un poco el precio si paga en el día.",
      description: "Motor 2.0 y caja manual de sexta. Distribución ya hecha y cubiertas en buen estado.",
    },
  },
  {
    uuid: "demo-ford-raptor",
    branch: "Zona Norte",
    age: 9,
    photos: ["/images/c5.jpg"],
    data: {
      name: "Ford F-150 Raptor", brand: "Ford", modelName: "F-150", version: "Raptor SuperCrew",
      year: 2018, condition: "USED", kilometers: 54000, motor: "3.5 V6 EcoBoost 450 cv", type: "PICKUP", doors: "4P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "4x4", color: "GRIS_OSCURO", price: 82000, currency: "USD", status: "AVAILABLE", show: true,
      acceptsTradeIn: true, financing: false,
      ownerNumber: 1, hasVTV: true, vtvExpires: monthsFromNow(3), serviceKm: 50000, serviceDate: monthsFromNow(-4),
      generalCondition: "VERY_GOOD", tireConditionFront: 60, tireConditionBack: 60, paintDetails: "Marcas de uso en la caja",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ASR_TRACTION", "HAS_CURTAIN_AIRBAG", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "HAS_PARKING_SENSOR", "WITH_BACKUP_CAMERA", "HAS_ELECTRIC_SEATS", "HAS_LEATHER_UPHOLSTERY", "HAS_APPLE_CARPLAY", "HAS_ANDROID_AUTO", "WITH_TOUCH_SCREEN_LCD", "WITH_LED_HEADLIGHTS", "WITH_NERF_BARS"],
      extras: ["Suspensión Fox"],
      licensePlate: "AC000CC", vinLast6: "D00003",
      description: "Suspensión de recorrido largo y tracción 4x4 con modos de manejo. Lista para el campo o para la ruta.",
    },
  },
  {
    uuid: "demo-ford-expedition",
    branch: "CABA",
    age: 13,
    photos: ["/images/c6.jpg"],
    data: {
      name: "Ford Expedition Limited", brand: "Ford", modelName: "Expedition", version: "Limited",
      year: 2019, condition: "USED", kilometers: 68000, motor: "3.5 V6 EcoBoost 380 cv", type: "SUV", doors: "5P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "4x4", color: "BLANCO", price: 71000, currency: "USD", status: "RESERVED", show: true,
      acceptsTradeIn: true, financing: true, downPayment: 35000,
      ownerNumber: 1, hasVTV: true, vtvExpires: monthsFromNow(7), serviceKm: 65000, serviceDate: monthsFromNow(-3),
      generalCondition: "EXCELLENT", tireConditionFront: 85, tireConditionBack: 85, paintDetails: "Toda original",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ISOFIX", "HAS_CURTAIN_AIRBAG", "HAS_BLIND_SIDE_ZONE_ALERT", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "HAS_PARKING_SENSOR", "WITH_BACKUP_CAMERA", "HAS_ELECTRIC_SEATS", "HAS_LEATHER_UPHOLSTERY", "HAS_APPLE_CARPLAY", "HAS_ANDROID_AUTO", "WITH_TOUCH_SCREEN_LCD", "HAS_LUGGAGE_ROOF_RACK"],
      extras: ["Ocho asientos"],
      licensePlate: "AD000DD", vinLast6: "D00004", internalNotes: "Seña recibida. Falta la verificación policial.",
      description: "Ocho asientos reales y baúl grande aun con la tercera fila en uso. Ideal para viajes largos en familia.",
    },
  },
  {
    uuid: "demo-mercedes-clase-s",
    branch: "Zona Norte",
    age: 18,
    photos: ["/demo/mercedes-clase-s-1.jpg"],
    data: {
      name: "Mercedes-Benz Clase S 500", brand: "Mercedes-Benz", modelName: "Clase S", version: "S 500",
      year: 2015, condition: "USED", kilometers: 98000, motor: "4.7 V8 biturbo 455 cv", type: "SEDAN", doors: "4P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "Trasera", color: "PLATEADO", price: 58000, currency: "USD", status: "AVAILABLE", show: true,
      acceptsTradeIn: false, financing: true, downPayment: 30000,
      // La VTV va vencida a proposito, para que la demo muestre como lo avisa la ficha.
      ownerNumber: 2, hasVTV: true, vtvExpires: monthsFromNow(-1), serviceKm: 95000, serviceDate: monthsFromNow(-5), batteryDate: monthsFromNow(-14),
      generalCondition: "VERY_GOOD", tireConditionFront: 55, tireConditionBack: 50, paintDetails: "Toda original",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ASR_TRACTION", "HAS_SIDE_IMPACT_AIRBAG", "HAS_CURTAIN_AIRBAG", "HAS_ALARM", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "HAS_PARKING_SENSOR", "WITH_BACKUP_CAMERA", "HAS_RAIN_SENSOR", "HAS_LIGHT_SENSOR", "HAS_SLIDING_ROOF", "HAS_ELECTRIC_SEATS", "HAS_HEATED_FRONT_SEATS", "HAS_LEATHER_UPHOLSTERY", "HAS_GPS", "HAS_ONBOARD_COMPUTER", "WITH_LED_HEADLIGHTS"],
      extras: ["Suspensión neumática"],
      licensePlate: "AA000EE", vinLast6: "D00005",
      description: "Suspensión neumática y motor V8. Historial de services completo en concesionario oficial.",
    },
  },
  {
    uuid: "demo-camaro-zl1",
    branch: "CABA",
    age: 24,
    photos: ["/images/c8.jpg"],
    data: {
      name: "Chevrolet Camaro ZL1", brand: "Chevrolet", modelName: "Camaro", version: "ZL1",
      year: 2018, condition: "USED", kilometers: 21000, motor: "6.2 V8 supercharged 650 cv", type: "COUPE", doors: "2P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "Trasera", color: "BLANCO", price: 95000, currency: "USD", status: "AVAILABLE", show: true,
      acceptsTradeIn: true, financing: false,
      ownerNumber: 1, hasVTV: true, vtvExpires: monthsFromNow(11), serviceKm: 20000, serviceDate: monthsFromNow(-6),
      generalCondition: "EXCELLENT", tireConditionFront: 90, tireConditionBack: 80, paintDetails: "Toda original",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ASR_TRACTION", "HAS_ALARM", "HAS_CLIMATE_CONTROL", "HAS_CRUISE_CONTROL", "WITH_BACKUP_CAMERA", "HAS_ELECTRIC_SEATS", "HAS_LEATHER_UPHOLSTERY", "HAS_APPLE_CARPLAY", "HAS_ANDROID_AUTO", "WITH_TOUCH_SCREEN_LCD", "WITH_LED_HEADLIGHTS"],
      extras: ["Frenos Brembo", "Pantalla en el parabrisas"],
      licensePlate: "AC000FF", vinLast6: "D00006",
      description: "Pocos kilómetros y siempre bajo techo. Se muestra con turno en la sucursal de CABA.",
    },
  },

  // Desde aca, los que no se ven en la web.
  {
    uuid: "demo-corolla-cross",
    branch: "Zona Oeste",
    age: 0,
    photos: [],
    data: {
      name: "Toyota Corolla Cross XEI Hybrid", brand: "Toyota", modelName: "Corolla Cross", version: "XEI HEV",
      year: 2022, condition: "USED", kilometers: 43000, motor: "1.8 híbrido 122 cv", type: "SUV", doors: "5P", gas: "HYBRID",
      gearbox: "CVT", drive: "Delantera", color: "PLATEADO", price: 31500, currency: "USD", status: "AVAILABLE", show: false,
      ownerNumber: 1, generalCondition: "VERY_GOOD",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "HAS_ISOFIX", "WITH_BACKUP_CAMERA", "WITH_TOUCH_SCREEN_LCD"], extras: [],
      licensePlate: "AF000GG", vinLast6: "D00007", internalNotes: "Recién ingresada. Faltan las fotos y el lavado antes de publicarla.",
      description: "",
    },
  },
  {
    uuid: "demo-cronos",
    branch: "Zona Oeste",
    age: 2,
    photos: [],
    data: {
      name: "Fiat Cronos Precision", brand: "Fiat", modelName: "Cronos", version: "1.3 Precision",
      year: 2023, condition: "USED", kilometers: 29000, motor: "1.3 GSE 99 cv", type: "SEDAN", doors: "4P", gas: "NAFTA_GNC",
      gearbox: "MANUAL", drive: "Delantera", color: "ROJO", price: 21500000, currency: "ARS", status: "AVAILABLE", show: false,
      ownerNumber: 1, generalCondition: "GOOD",
      equipment: [...BASIC, "HAS_ISOFIX", "HAS_FABRIC_UPHOLSTERY", "WITH_TOUCH_SCREEN_LCD"], extras: ["Equipo de GNC de quinta generación"],
      licensePlate: "AG000HH", vinLast6: "D00008", internalNotes: "Revisar la oblea del GNC antes de publicarlo.",
      description: "",
    },
  },
  {
    uuid: "demo-hilux",
    branch: "Zona Norte",
    age: 35,
    photos: [],
    data: {
      name: "Toyota Hilux SRX", brand: "Toyota", modelName: "Hilux", version: "SRX 4x4",
      year: 2021, condition: "USED", kilometers: 88000, motor: "2.8 TDI 204 cv", type: "PICKUP", doors: "4P", gas: "DIESEL",
      gearbox: "AUTOMATIC", drive: "4x4", color: "NEGRO", price: 43000, currency: "USD", status: "SOLD", show: true,
      ownerNumber: 1, generalCondition: "VERY_GOOD",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "WITH_BACKUP_CAMERA", "WITH_BED_COVER", "WITH_NERF_BARS"], extras: [],
      licensePlate: "AE000II", vinLast6: "D00009", description: "",
    },
  },
  {
    uuid: "demo-amarok",
    branch: "CABA",
    age: 48,
    photos: [],
    data: {
      name: "Volkswagen Amarok V6 Highline", brand: "Volkswagen", modelName: "Amarok", version: "V6 Highline",
      year: 2020, condition: "USED", kilometers: 95000, motor: "3.0 V6 TDI 258 cv", type: "PICKUP", doors: "4P", gas: "DIESEL",
      gearbox: "AUTOMATIC", drive: "Integral", color: "GRIS", price: 38500, currency: "USD", status: "SOLD", show: true,
      ownerNumber: 2, generalCondition: "GOOD",
      equipment: [...BASIC, "HAS_STABILITY_CONTROL", "WITH_BACKUP_CAMERA", "HAS_LEATHER_UPHOLSTERY"], extras: [],
      licensePlate: "AE000JJ", vinLast6: "D00010", description: "",
    },
  },
  {
    uuid: "demo-peugeot-208",
    branch: "CABA",
    age: 60,
    photos: [],
    data: {
      name: "Peugeot 208 Feline", brand: "Peugeot", modelName: "208", version: "1.6 Feline",
      year: 2022, condition: "USED", kilometers: 37000, motor: "1.6 115 cv", type: "HATCHBACK", doors: "5P", gas: "NAFTA",
      gearbox: "AUTOMATIC", drive: "Delantera", color: "AZUL", price: 24800000, currency: "ARS", status: "SOLD", show: true,
      ownerNumber: 1, generalCondition: "EXCELLENT",
      equipment: [...BASIC, "HAS_ISOFIX", "WITH_BACKUP_CAMERA", "WITH_PANORAMIC_SOLAR_ROOF"], extras: [],
      licensePlate: "AF000KK", vinLast6: "D00011", description: "",
    },
  },
];

export type DemoLead = {
  name: string;
  surname: string;
  phone: string;
  city: string;
  contactType: string;
  status: "Pendiente" | "Gestionando" | "Negociando" | "Vendido" | "Perdido";
  observations: string;
  // uuid del auto que le interesa, uno de la lista de arriba.
  carUUID: string;
  // Hace cuantos dias entro y hace cuantos se toco por ultima vez.
  age: number;
  touched: number;
  // El usado que entrega, si entrega uno.
  tradeIn?: { leadName: string; leadYear: string; leadKilometers: string; leadMotor: string; leadType: string; leadCurrency: string; leadPrice: string; leadObservations: string };
  // due: en cuantos dias vence. Las que tienen done ya estan hechas.
  tasks?: { title: string; due: number; done?: string }[];
};

// Los telefonos son todos 11 0000 00xx, que no existen: asi nadie le escribe por error a una persona real.
export const leads: DemoLead[] = [
  { name: "Martín", surname: "Quiroga", phone: "1100000001", city: "Vicente López", contactType: "Whatsapp", status: "Pendiente", carUUID: "demo-tiguan-allspace", age: 0, touched: 0, observations: "Pregunta por la entrega y si hay otro color." },
  { name: "Carla", surname: "Benítez", phone: "1100000002", city: "Morón", contactType: "Instagram", status: "Pendiente", carUUID: "demo-sandero-rs", age: 1, touched: 1, observations: "Quiere saber si se financia sin anticipo." },
  {
    name: "Julián", surname: "Ferro", phone: "1100000003", city: "CABA", contactType: "Mercado Libre", status: "Gestionando", carUUID: "demo-bmw-530i", age: 5, touched: 1, observations: "Viene a verlo esta semana. Entrega un Golf.",
    tradeIn: { leadName: "Volkswagen Golf Highline", leadYear: "2016", leadKilometers: "102000", leadMotor: "1.4 TSI", leadType: "HATCHBACK", leadCurrency: "USD", leadPrice: "17500", leadObservations: "Único dueño, con un detalle en la puerta trasera." },
    tasks: [
      { title: "Coordinar la visita a la sucursal", due: 0 },
      { title: "Pedir las fotos del Golf", due: -2, done: "Mandó seis fotos y la cédula." },
    ],
  },
  { name: "Sofía", surname: "Almada", phone: "1100000004", city: "San Isidro", contactType: "Presencial", status: "Gestionando", carUUID: "demo-ford-raptor", age: 8, touched: 2, observations: "La vio en el salón. Lo consulta con el marido.", tasks: [{ title: "Llamar para saber qué decidió", due: -1 }] },
  {
    name: "Diego", surname: "Paredes", phone: "1100000005", city: "Pilar", contactType: "Referido", status: "Negociando", carUUID: "demo-ford-expedition", age: 12, touched: 1, observations: "Dejó la seña. Falta la verificación policial.",
    tradeIn: { leadName: "Toyota SW4 SRX", leadYear: "2017", leadKilometers: "134000", leadMotor: "2.8 TDI", leadType: "SUV", leadCurrency: "USD", leadPrice: "33000", leadObservations: "Con service recién hecho." },
    tasks: [
      { title: "Sacar turno para la verificación", due: 2 },
      { title: "Revisar la SW4 en el taller", due: -4, done: "Está bien. Necesita dos cubiertas." },
    ],
  },
  { name: "Lucas", surname: "Medina", phone: "1100000006", city: "Quilmes", contactType: "Llamada", status: "Negociando", carUUID: "demo-mercedes-clase-s", age: 15, touched: 3, observations: "Ofreció 55.000 dólares al contado.", tasks: [{ title: "Pasarle la contraoferta", due: 1 }] },
  { name: "Paula", surname: "Ríos", phone: "1100000007", city: "Tigre", contactType: "Whatsapp", status: "Vendido", carUUID: "demo-hilux", age: 34, touched: 2, observations: "Entregada. Pidió que le avisemos cuando toque el service." },
  { name: "Hernán", surname: "Sosa", phone: "1100000008", city: "CABA", contactType: "Facebook", status: "Vendido", carUUID: "demo-amarok", age: 45, touched: 32, observations: "Pagó con transferencia." },
  { name: "Valentina", surname: "Correa", phone: "1100000009", city: "Lanús", contactType: "Mercado Libre", status: "Perdido", carUUID: "demo-camaro-zl1", age: 22, touched: 10, observations: "Compró otro auto a un particular." },
];

// Lo que mandan los formularios de la web, armado igual que en QuoteWizard y ContactForm.
export const questions = [
  { name: "Ramiro", surname: "Luna", phone: "1100000010", vehicleYear: "2018", vehicleKm: "76000", vehicleInfo: "Peugeot 308 Feline · Nafta, automática · Choques: Nunca · Services: Oficiales al día · Sucursal: CABA · Lo quiere usar como parte de pago", age: 0 },
  { name: "Agustina", surname: "Vera", phone: "1100000011", vehicleYear: "2020", vehicleKm: "51000", vehicleInfo: "Chevrolet Onix LTZ · Nafta, manual · Choques: Nunca · Services: Oficiales al día · Sucursal: Zona Oeste · Quiere venderlo", age: 1 },
  { name: "Tomás", surname: "Ibarra", phone: "1100000012", vehicleYear: "-", vehicleKm: "-", vehicleInfo: "[Contacto · Otro] · Hola, ¿los sábados atienden en Vicente López? · Sucursal: Zona Norte", age: 2 },
];

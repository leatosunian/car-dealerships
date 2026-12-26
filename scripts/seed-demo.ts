// Carga la base de la demo con usuarios, sucursales, autos, leads y consultas inventados.
// Los datos estan en scripts/demo-data.ts. Antes de correrlo hay que crear un archivo .env.demo.local
// con MONGO_URL (la de la demo), DEMO_ADMIN_PASSWORD y DEMO_SELLER_PASSWORD. Se usa asi:
//   npx tsx --env-file=.env.demo.local scripts/seed-demo.ts            muestra que haria, sin escribir
//   npx tsx --env-file=.env.demo.local scripts/seed-demo.ts --apply    carga una base vacia
//   npx tsx --env-file=.env.demo.local scripts/seed-demo.ts --apply --reset    borra todo y carga de nuevo
// El ultimo sirve para dejar la demo como nueva despues de que varios la hayan tocado.
import mongoose from "mongoose";
import AdminModel from "../app/models/admin";
import BranchModel from "../app/models/branch";
import BudgetModel from "../app/models/budget";
import CarModel from "../app/models/car";
import CarImageModel from "../app/models/carimage";
import LeadModel from "../app/models/lead";
import LeadVehiclesModel from "../app/models/leadvehicles";
import PageLeadModel from "../app/models/pagelead";
import TaskModel from "../app/models/task";
import { hashPassword } from "../lib/password";
import { pickEditable } from "../lib/vehicle/editable";
import { branches, cars, daysFromNow, leads, questions } from "./demo-data";

// Las colecciones que usa el sistema. Son las que se miran para saber si la base esta vacia y las
// que borra --reset. Los presupuestos no se cargan, pero alguien puede haber hecho uno en la demo.
const MODELS: mongoose.Model<any>[] = [
  AdminModel, BranchModel, BudgetModel, CarModel, CarImageModel, LeadModel, LeadVehiclesModel, PageLeadModel, TaskModel,
];

// Lee una contraseña del entorno. Van ahi y no escritas aca porque el repositorio es publico.
function password(name: string) {
  const value = process.env[name] ?? "";
  if (value.length < 10) throw new Error(`Falta ${name}, o tiene menos de 10 caracteres.`);
  return value;
}

async function main() {
  const apply = process.argv.includes("--apply");
  const reset = process.argv.includes("--reset");
  const adminPassword = password("DEMO_ADMIN_PASSWORD");
  const sellerPassword = password("DEMO_SELLER_PASSWORD");
  if (!process.env.MONGO_URL) throw new Error("Falta MONGO_URL.");

  // Sin autoCreate y autoIndex Mongoose no crea colecciones al conectarse, asi la corrida de
  // prueba de verdad no escribe nada.
  await mongoose.connect(process.env.MONGO_URL, { autoCreate: false, autoIndex: false });
  const dbName = mongoose.connection.db!.databaseName;

  // El freno mas importante: solo sigue si la base tiene demo en el nombre, por ejemplo cd-demo.
  // Es mejor que prohibir cd-data-prod, porque tambien frena con la base de cualquier otro cliente
  // y cuando a la direccion le falta el nombre, que en Mongo termina en una base llamada test.
  if (!/(^|[-_])demo($|[-_])/i.test(dbName)) {
    throw new Error(`La base se llama "${dbName}" y este script solo escribe en una de demo, por ejemplo cd-demo. No se toco nada.`);
  }

  const counts = await Promise.all(MODELS.map((m) => m.countDocuments()));
  const existing = counts.reduce((a, b) => a + b, 0);
  console.log(`Base: ${dbName}. Tiene ${existing} documento(s).`);
  console.log(`Para cargar: 2 usuarios, ${branches.length} sucursales, ${cars.length} autos, ${leads.length} leads y ${questions.length} consultas.`);

  if (!apply) {
    console.log(existing ? "Para borrar lo que hay y cargar de nuevo, agrega --apply --reset." : "Para cargarla, agrega --apply.");
    return;
  }
  if (existing && !reset) throw new Error("La base ya tiene datos. Para borrarlos y cargar de nuevo, agrega --reset.");
  if (reset) for (const model of MODELS) await model.deleteMany({});

  await seed(adminPassword, sellerPassword);
  console.log("Lista. Se entra al panel con los usuarios admin y vendedora, y las contraseñas que pusiste en el archivo.");
}

async function seed(adminPassword: string, sellerPassword: string) {
  const admin = { name: "Laura", surname: "Méndez", phone: "1100000100", email: "laura@example.com" };
  const seller = { name: "Camila", surname: "Ortiz", phone: "1100000101", email: "camila@example.com" };
  const [, sellerDoc] = await AdminModel.create([
    { ...admin, username: "admin", role: "ADMIN", uuid: "demo-admin", password: await hashPassword(adminPassword) },
    { ...seller, username: "vendedora", role: "EMPLOYEE", uuid: "demo-vendedora", password: await hashPassword(sellerPassword) },
  ], { ordered: true });

  const branchDocs = await BranchModel.create(branches, { ordered: true });
  const branchByName = new Map(branchDocs.map((b: any) => [b.branchName, b]));

  // timestamps en false deja poner las fechas a mano. Si no, Mongoose les pone a todos la hora de
  // ahora, y el orden de la web y las ventas del mes no tendrian sentido.
  const manualDates = { timestamps: false, ordered: true };

  await CarModel.create(
    cars.map((car) => ({
      // Pasa por la misma funcion que usa la API, asi los autos quedan igual que cargados a mano.
      ...pickEditable({ ...car.data, branchID: String(branchByName.get(car.branch)._id) }),
      uuid: car.uuid,
      imagePath: car.photos[0] ?? "",
      imagePublicID: car.photos[0] ? publicID(car.photos[0]) : "",
      createdAt: daysFromNow(-car.age),
      updatedAt: daysFromNow(-car.age),
    })),
    manualDates
  );

  // slice(1) porque la primera foto es la portada, que vive en el auto y no en la galeria.
  const gallery = cars.flatMap((car) =>
    car.photos.slice(1).map((path, i) => ({ carID: car.uuid, path, uuid: `${car.uuid}-${i + 1}`, public_id: publicID(path), order: i }))
  );
  await CarImageModel.create(gallery, { ordered: true });

  const carByUUID = new Map(cars.map((c) => [c.uuid, c]));
  for (const lead of leads) {
    const carName = String(carByUUID.get(lead.carUUID)!.data.name);
    const dates = { createdAt: daysFromNow(-lead.age), updatedAt: daysFromNow(-lead.touched) };
    const pending = lead.tasks?.find((t) => !t.done);
    const [doc] = await LeadModel.create(
      [{
        name: lead.name, surname: lead.surname, phone: lead.phone, city: lead.city,
        contactType: lead.contactType, status: lead.status, observations: lead.observations,
        interestedIn: carName, interestedInName: carName,
        leadVehicleName: lead.tradeIn?.leadName ?? "No especificado.",
        employeeID: String(sellerDoc._id),
        // Los mismos textos que escribe el sistema: "Crear tarea" en un lead nuevo y un guion cuando
        // ya no queda nada pendiente.
        pendingTask: pending?.title ?? (lead.status === "Pendiente" ? "Crear tarea" : "-"),
        ...dates,
      }],
      manualDates
    );
    await LeadVehiclesModel.create({ leadID: String(doc._id), leadPrefVehicleUUID: lead.carUUID, leadName: "", ...lead.tradeIn });
    for (const task of lead.tasks ?? []) {
      await TaskModel.create({
        leadID: String(doc._id),
        title: task.title,
        dateToDo: midday(task.due),
        status: task.done ? "Completada" : "Pendiente",
        // El modelo pide estos dos datos siempre. En una tarea pendiente la pantalla manda la fecha
        // de hoy y la palabra empty, y aca se hace igual.
        completedDate: midday(task.done ? task.due : 0),
        observations: task.done ?? "empty",
      });
    }
  }

  await PageLeadModel.create(
    questions.map(({ age, ...q }) => ({ ...q, status: "PENDING", employeeAsignedID: "-", createdAt: daysFromNow(-age), updatedAt: daysFromNow(-age) })),
    manualDates
  );
}

// Las tareas van a las 15 UTC, que en Argentina son las 12 del mediodia. Asi caen en el dia correcto
// aunque el script corra a la noche o en un servidor con otra zona horaria.
function midday(days: number) {
  const date = daysFromNow(days);
  date.setUTCHours(15, 0, 0, 0);
  return date;
}

// Las fotos de la demo estan en la carpeta public y no en Cloudinary, pero el panel necesita un id para
// cambiar la portada. Se arma con la ruta, por ejemplo /demo/sandero-rs-1.jpg da demo-local/sandero-rs-1.
// Si alguien borra la foto, Cloudinary contesta que ese id no existe y no pasa nada mas.
function publicID(path: string) {
  return `demo-local/${path.split("/").pop()!.replace(/\.\w+$/, "")}`;
}

main()
  .catch((error) => {
    console.error("No se cargo la demo:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  // Sin cerrar la conexion el proceso queda colgado, tambien cuando corto por un error.
  .finally(() => mongoose.disconnect());

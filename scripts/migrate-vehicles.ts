// Pasa los autos ya cargados al modelo nuevo. Se corre una vez por base de datos:
//   npx tsx --env-file=.env.local scripts/migrate-vehicles.ts
// Asi solo muestra lo que cambiaria. Para que escriba de verdad hay que agregar --apply, y ahi
// antes de tocar nada guarda una copia de los autos en la carpeta backups.
// No borra los campos ni la coleccion viejos: quedan en la base hasta revisar el resultado.
import { mkdirSync, writeFileSync } from "node:fs";
import mongoose from "mongoose";
import { migrateCar } from "../lib/vehicle/migrate";

async function main() {
  const apply = process.argv.includes("--apply");
  await mongoose.connect(process.env.MONGO_URL!);
  const db = mongoose.connection.db!;
  const cars = await db.collection("cars").find().toArray();
  const items = await db.collection("car_confortsecurities").find().toArray();
  console.log(`Base: ${db.databaseName}. Autos: ${cars.length}.`);

  if (apply) {
    mkdirSync("backups", { recursive: true });
    // La fecha lleva dos puntos y Windows no los permite en el nombre de un archivo.
    const file = `backups/autos-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    // EJSON guarda tambien el tipo de cada dato (ObjectId, fecha), asi la copia se puede restaurar igual.
    writeFileSync(file, mongoose.mongo.BSON.EJSON.stringify({ cars, items }, undefined, 2, { relaxed: false }));
    console.log(`Copia guardada en ${file}`);
  }

  let changed = 0;
  const used = new Set<string>();
  for (const car of cars) {
    // El editor viejo guardaba los items con el _id del auto y la web los buscaba por uuid,
    // asi que se miran los dos.
    const own = items.filter((i) => i.carID === String(car._id) || i.carID === car.uuid);
    own.forEach((i) => used.add(String(i._id)));
    const set = migrateCar(car, own.map((i) => ({ key: String(i.key), value: String(i.value) })));
    if (!Object.keys(set).length) continue;
    changed++;
    console.log(`\n${String(car.name).trim()} (${car.uuid})`);
    for (const [key, value] of Object.entries(set)) console.log(`  ${key}: ${JSON.stringify(car[key] ?? null)} pasa a ${JSON.stringify(value)}`);
    if (apply) await db.collection("cars").updateOne({ _id: car._id }, { $set: set });
  }

  const orphans = items.length - used.size;
  if (orphans) console.log(`\n${orphans} item(s) de confort y seguridad son de autos que ya no existen. No se tocan.`);
  console.log(`\n${apply ? "Autos cambiados" : "Autos que cambiarian"}: ${changed}.${apply || !changed ? "" : " Para aplicarlo, agrega --apply."}`);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("No se pudo migrar:", error instanceof Error ? error.message : error);
  process.exit(1);
});

// Cifra las contraseñas de los usuarios del admin que quedaron guardadas tal cual se escribieron.
// Se corre una sola vez por base de datos, despues de subir la version nueva del login:
//   node --env-file=.env.local scripts/hash-passwords.mjs
// Asi solo muestra cuantas va a convertir. Para que escriba de verdad hay que agregar --apply.
// Cuidado si otra version vieja del sistema usa la misma base: esa compara la contraseña sin
// cifrar, asi que nadie podria entrar mas por ahi.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

const apply = process.argv.includes("--apply");

await mongoose.connect(process.env.MONGO_URL);
const users = mongoose.connection.db.collection("admin_users");
console.log(`Base: ${mongoose.connection.db.databaseName}`);

let pending = 0;
for await (const user of users.find({}, { projection: { username: 1, password: 1 } })) {
  // Las que ya arrancan como un hash de bcrypt se saltean, por eso se puede correr dos veces.
  if (typeof user.password !== "string" || /^\$2[aby]\$\d{2}\$/.test(user.password)) continue;
  pending++;
  console.log(`${apply ? "Convertida" : "Sin cifrar"}: ${user.username}`);
  if (apply) {
    // El filtro lleva la contraseña vieja: si alguien la cambio desde el panel justo en el medio,
    // no se la pisa.
    await users.updateOne(
      { _id: user._id, password: user.password },
      { $set: { password: await bcrypt.hash(user.password, 12) } }
    );
  }
}

if (!pending) console.log("No queda ninguna contraseña sin cifrar.");
else if (!apply) console.log(`Son ${pending}. Para convertirlas, volve a correrlo con --apply.`);
await mongoose.disconnect();

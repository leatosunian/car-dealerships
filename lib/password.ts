import bcrypt from "bcryptjs";

// Todo lo que tiene que ver con guardar y comparar contraseñas de los usuarios del admin.
// Lo usan el login (lib/auth.ts) y el alta y edicion de empleados (app/api/employees).

// Un hash de bcrypt siempre arranca con $2a$, $2b$ o $2y$. Sirve para distinguir una contraseña
// ya cifrada de una vieja que quedo guardada tal cual se escribio.
export function isHashed(value: string) {
  return /^\$2[aby]\$\d{2}\$/.test(value);
}

// Cifra una contraseña para guardarla en la base. Es de ida nomas: del hash no se puede volver
// a la contraseña. El 12 es cuanto trabajo le cuesta calcularlo, y con ese valor probar millones
// de claves se vuelve lentisimo para alguien que se robe la base, pero el login casi ni lo nota.
export function hashPassword(plain: string) {
  return bcrypt.hash(plain, 12);
}

// Compara lo que escribieron en el login contra lo guardado.
// Si lo guardado todavia es una contraseña vieja sin cifrar la compara directo, para que nadie
// quede afuera del panel hasta que se corra scripts/hash-passwords.mjs. Cuando esten todas
// convertidas, la linea del isHashed se puede borrar.
export async function verifyPassword(plain: string, stored: string) {
  if (!isHashed(stored)) return plain === stored;
  return bcrypt.compare(plain, stored);
}

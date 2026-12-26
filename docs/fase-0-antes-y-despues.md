# Fase 0: antes y después

Todo lo que cambió en el código para proteger el admin, agrupado por idea. Son 52 archivos, pero la mayoría repite los mismos tres cambios: si entendés los puntos 1, 2 y 3, entendiste casi todo.

El detalle línea por línea está en [fase-0.diff](fase-0.diff). Ahí, las líneas con `-` son las que se sacaron y las que tienen `+` son las nuevas. Solo incluye los cambios de esta fase, no los que vos ya tenías pendientes.

## El recorrido completo

Esto pasa ahora cuando alguien aprieta Guardar en el admin:

```
Pantalla ── fetch ──► Ruta de la API
                        │
                        ├─ 1. requireSession: ¿está logueado?
                        │       no ──► 401, y la pantalla lo manda al login
                        │       sí, pero sin permiso ──► 403
                        │
                        ├─ 2. hace el trabajo con Mongo
                        │       falla ──► fail: 400 o 500
                        │
                        └─ 3. contesta 200 con los datos
                                  │
Pantalla ◄── readJson ────────────┘
   si vino un error, avisa en vez de decir "guardado"
```

## 1. Pedir sesión en cada ruta

Se repite 58 veces, en 30 archivos de `app/api`. Ejemplo: `app/api/cars/route.ts`.

**Antes**

```ts
export async function POST(request: NextRequest) {
  await connectDB();
  const data = await request.json();
```

**Después**

```ts
export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
```

**Por qué.** `proxy.ts` protege `/admin/dashboard`, o sea las pantallas. Pero una pantalla es solo una forma de llamar a la API: con la dirección alcanzaba para llamarla directo y borrar un auto sin pasar por el login.

**Cómo funciona.** `requireSession` está en `lib/session.ts` y devuelve una de dos cosas:

- `null` si la persona puede pasar. El `if` no se cumple y la ruta sigue.
- Una respuesta de error ya armada si no puede. La ruta la devuelve y termina ahí, sin tocar la base.

En empleados y sucursales, crear, editar y borrar lleva `requireSession("ADMIN")`: un vendedor logueado recibe 403.

La única ruta sin este control, además del login, es `POST /api/leads/page`, porque la usan los visitantes de la web.

## 2. Contestar con el código de error correcto

Se repite 53 veces. Ejemplo: `app/api/branches/route.ts`.

**Antes**

```ts
} catch (error) {
  return NextResponse.json({ msg: "BRANCH_CREATION_ERROR" });
}
```

**Después**

```ts
} catch (error) {
  return fail("BRANCH_CREATION_ERROR", error);
}
```

**Por qué.** `NextResponse.json` contesta con estado 200 si no le decís otra cosa, y 200 quiere decir "salió bien". El servidor fallaba y contestaba que todo bien.

**Cómo funciona.** `fail` está en `lib/api-error.ts`. Mira qué tipo de error fue y elige el número:

| Código | Qué significa | Ejemplo |
|---|---|---|
| 400 | Mandaste mal los datos | Falta un campo obligatorio |
| 401 | No sé quién sos | No hay sesión o venció |
| 403 | Sé quién sos, pero no podés | Un vendedor quiere crear un usuario |
| 404 | Eso no existe | Un auto que ya se borró |
| 500 | Falló el servidor | Se cortó la conexión con Mongo |

También escribe el error en la consola del servidor. Antes, en muchas rutas, se perdía.

En las rutas de un auto y de un lead se sumó el 404. Antes, buscar un auto inexistente devolvía `null` con un 200.

## 3. Que la pantalla se entere de que falló

En 13 pantallas del admin. Ejemplo: `app/admin/dashboard/branches/page.tsx`.

**Antes**

```ts
const newBranch = await fetch("/api/branches", {
  method: "POST",
  body: JSON.stringify(values),
}).then((response) => response.json());
toast({ description: "¡Nueva sucursal creada!" });
```

**Después**

```ts
const newBranch = await fetch("/api/branches", {
  method: "POST",
  body: JSON.stringify(values),
}).then(readJson);
toast({ description: "¡Nueva sucursal creada!" });
```

**Por qué.** `fetch` solo tira error si no hay conexión. Si el servidor contesta 400 o 500, para `fetch` salió todo bien y el código sigue de largo hasta el cartel de éxito.

**Cómo funciona.** `readJson` está en `lib/read-json.ts`. Si la respuesta es un error, hace `throw`, y eso salta al `catch` que cada pantalla ya tenía y que casi nunca se usaba. Si es un 401, además manda al login.

**El caso más peligroso** era `VehicleEditor.tsx`. Solo reconocía un error puntual:

```ts
}).then((r) => r.json());
if (!res || res.msg === "ERROR_EDIT_CAR") throw new Error();
```

Con la sesión vencida, la API contesta `UNAUTHORIZED`. Como ese texto no estaba contemplado, el editor lo habría tomado como un auto guardado. Con `readJson` cualquier error frena.

## 4. El login

El código se mudó de `app/api/auth/[...nextauth]/route.ts` a `lib/auth.ts`, porque `requireSession` también necesita esa configuración.

**Antes**

```ts
if (credentials?.password !== userExists.password) {
  throw new Error("WRONG_PASSWORD");
}
return userExists;
```

**Después**

```ts
if (!user || !(await verifyPassword(password, user.password))) return null;
return toSessionUser(user);
```

Cambian dos cosas:

- **Cómo se compara.** Antes eran dos textos iguales. Ahora `verifyPassword` compara contra la versión cifrada.
- **Qué se devuelve.** `userExists` era el documento completo de Mongo, con la contraseña adentro, y terminaba en el navegador. `toSessionUser` elige uno por uno los datos que sí pueden viajar.

También se controla que usuario y contraseña sean texto. Si alguien mandara `{ $ne: null }` como usuario, Mongo lo leería como una condición ("cualquiera que no sea vacío") y no como un nombre.

## 5. Las contraseñas

Archivo nuevo: `lib/password.ts`. Se usa al crear o editar un empleado y al entrar.

| | Antes | Después |
|---|---|---|
| En la base | `pedro123` | `$2b$12$Xk9...` |
| Si alguien roba la base | Tiene todas las claves | Tiene que probar de a una, muy lento |
| Para verificar | `clave === guardada` | `bcrypt.compare(clave, guardada)` |

Esto es un **hash**: una cuenta que se puede hacer en un solo sentido. De la contraseña sale el hash, pero del hash no se vuelve a la contraseña. Para verificar, bcrypt repite la cuenta con lo que escribiste y se fija si da lo mismo.

`scripts/hash-passwords.mjs` convierte las que ya estaban guardadas. Hasta que se corra, el login acepta las dos formas.

## 6. Empleados: no guardar cualquier cosa

Archivo: `app/api/employees/route.ts`.

**Antes**

```ts
const data = await request.json();
console.log(data);
const newUser = await AdminModel.create(data);
return NextResponse.json({ msg: "USER_CREATED", newUser });
```

**Después**

```ts
const data = await request.json();
const employee = await toEmployee(data);
const created = await AdminModel.create({ ...employee, username: data.username, uuid: data.uuid });
const { password, ...newUser } = created.toObject();
return NextResponse.json({ msg: "USER_CREATED", newUser });
```

- `toEmployee` copia solo los campos permitidos y cifra la contraseña.
- Se fue el `console.log(data)`, que dejaba la contraseña escrita en los logs.
- La línea de `const { password, ...newUser }` separa la contraseña del resto, para no devolverla.

## 7. El formulario público

Archivo: `app/api/leads/page/route.ts`. Es la misma idea del punto 6, y acá importa más porque lo puede llamar cualquiera.

**Antes**

```ts
const data = await request.json();
data.status = "PENDING";
data.employeeAsignedID = "-";
const newQuestion = await PageLeadModel.create(data);
```

**Después**

```ts
const { name, surname, phone, vehicleInfo, vehicleYear, vehicleKm } = await request.json();
await PageLeadModel.create({
  name, surname, phone, vehicleInfo, vehicleYear, vehicleKm,
  status: "PENDING",
  employeeAsignedID: "-",
});
```

## 8. El agujero de las fotos

Archivo: `app/api/gallery/getimage/[pathName]/route.ts`.

**Antes**

```ts
const { pathName } = params;
const filePath = path.join(process.cwd(), `uploads/carGallery/${pathName}`);
```

**Después**

```ts
const pathName = path.basename(params.pathName);
const filePath = path.join(process.cwd(), `uploads/carGallery/${pathName}`);
```

**Por qué.** En una ruta de archivos, `..` significa "subí una carpeta":

| Alguien pide | Antes abría | Ahora busca |
|---|---|---|
| `foto.jpg` | `uploads/carGallery/foto.jpg` | Lo mismo |
| `../../.env.local` | `.env.local`, con tus claves | `uploads/carGallery/.env.local`, que no existe |

`path.basename` se queda solo con lo que está después de la última barra. Este ataque se llama *path traversal*.

## 9. El listado de stock

Archivo: `app/admin/dashboard/stock/page.tsx`.

**Antes**

```ts
const carsFetch = await fetch(`${process.env.NEXTAUTH_URL}/api/cars`, {
  method: "GET",
  cache: "no-store",
});
const cars = await carsFetch.json();
```

**Después**

```ts
await connectDB();
const cars = await CarModel.find().sort({ createdAt: -1 }).lean();
return JSON.parse(JSON.stringify(cars));
```

**Por qué.** Esta página se arma en el servidor. El servidor se llamaba a sí mismo por internet, y ese pedido no lleva la cookie de quien está logueado: con el punto 1, habría recibido un 401. Además era una vuelta de más, porque ya está al lado de la base.

Dos detalles:

- `JSON.parse(JSON.stringify(cars))` pasa las fechas y los ids de Mongo a texto. Next no deja mandar esos objetos del servidor al navegador.
- `export const dynamic = "force-dynamic"` hace que se arme en cada visita. Sin eso, Next la genera una vez al compilar y el stock quedaría congelado.

## 10. La primera tarea de un lead

Archivo: `app/api/tasks/route.ts`.

**Antes**

```ts
const updatedLead = await LeadModel.findOneAndUpdate(
  data.leadID,
```

**Después**

```ts
const updatedLead = await LeadModel.findByIdAndUpdate(
  data.leadID,
```

**Por qué.** `findOneAndUpdate` espera un filtro, como `{ _id: "..." }`, y recibía el id suelto. La tarea se guardaba, pero el lead no pasaba a "En gestión". Como la ruta contestaba 200 aunque fallara (punto 2), nunca se notó.

## Archivo por archivo

| Archivos | Puntos |
|---|---|
| `lib/session.ts`, `lib/api-error.ts`, `lib/read-json.ts` | Nuevos: 1, 2 y 3 |
| `lib/auth.ts`, `lib/password.ts`, `scripts/hash-passwords.mjs` | Nuevos: 4 y 5 |
| `app/api/auth/[...nextauth]/route.ts` | 4 |
| `app/api/employees/route.ts` | 1, 2 y 6 |
| `app/api/branches/route.ts` | 1 (con ADMIN) y 2 |
| `app/api/leads/page/route.ts` | 1 (solo el GET), 2 y 7 |
| `app/api/gallery/getimage/[pathName]/route.ts` | 1 y 8 |
| `app/api/tasks/route.ts` | 1, 2 y 10 |
| `app/api/cars/[uuid]/route.ts`, `app/api/leads/[id]/route.ts` | 1 y 2, con el 404 |
| `app/api/budgets/route.ts`, `gallery/route.ts`, `gallery/thumbnail/route.ts`, `gallery/[uuid]/route.ts` | Solo 1 |
| Las otras 19 rutas de `app/api` | 1 y 2 |
| `app/admin/dashboard/stock/page.tsx` | 9 |
| Las páginas de empleados y sucursales, `BranchesChart`, `EmployeesChart`, `Budget`, `LeadBudgetsList`, `LeadDetails`, `LeadEditInfo`, `LeadsChart`, `NewLeadForm`, `NewLeadVehiclesForm`, `QuestionsChart` y `VehicleEditor` | 3 |
| `package.json` | Suma `bcryptjs`, la librería que cifra |

Al borrar un lead, la API contestaba `CAR_DELETED` en vez de `LEAD_DELETED`, y por eso nunca salía el cartel de "Lead eliminado". También quedó corregido.

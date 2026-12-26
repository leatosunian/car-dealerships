# Plan: carga de vehículos y conexión con Mercado Libre

Escrito el 16/12/2026. La documentación de Mercado Libre (ML) cambia seguido: antes de empezar cada fase de ML, volvé a abrir las páginas de la sección [Fuentes](#fuentes).

## Índice

1. [Qué vamos a construir](#1-qué-vamos-a-construir)
2. [Conceptos que vas a usar](#2-conceptos-que-vas-a-usar)
3. [Mapa de fases](#3-mapa-de-fases)
4. [Fase 0: base segura](#fase-0-base-segura)
5. [Fase 1: modelo y carga de vehículos](#fase-1-modelo-y-carga-de-vehículos)
6. [Fase 2: demo en Netlify y aplicación de ML](#fase-2-demo-en-netlify-y-aplicación-de-ml)
7. [Fase 3: botón Conectar Mercado Libre](#fase-3-botón-conectar-mercado-libre)
8. [Fase 4: publicar desde el admin](#fase-4-publicar-desde-el-admin)
9. [Fase 5: notificaciones e importación](#fase-5-notificaciones-e-importación)
10. [Fase 6: contactos y métricas](#fase-6-contactos-y-métricas)
11. [Fase 7: varios clientes](#fase-7-varios-clientes)
12. [Decisiones tomadas](#decisiones-tomadas)
13. [Lo que falta confirmar](#lo-que-falta-confirmar)
14. [Fuentes](#fuentes)

---

## 1. Qué vamos a construir

Hoy el auto se carga en el admin y se ve en la web. Al terminar, el mismo auto también se publica en ML, y los avisos que la concesionaria ya tenía en ML se pueden traer al sistema.

```
                  ┌────────────────────┐
  Vendedor carga  │       ADMIN        │
  el auto ──────► │  (la base manda)   │
                  └─────────┬──────────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
        Web pública                Mercado Libre
                                          │
              ┌───────────────────────────┘
              ▼
   Vuelven al admin: cambios de precio y estado,
   avisos creados en ML y contactos de interesados
```

**La regla principal: tu base es la fuente de verdad y ML es un canal.** Si un dato es distinto en los dos lados, en general gana el admin. Las excepciones son el precio y el estado, que la gente suele tocar desde la app de ML: esos también vuelven.

¿Por qué no al revés? Porque un aviso de ML depende de un paquete pago y tiene vencimiento. Si la web leyera de ML, el día que vence el paquete el sitio quedaría vacío. Además ML no guarda datos tuyos como el informe de revisión o las notas internas.

---

## 2. Conceptos que vas a usar

| Concepto | Qué es | Dónde aparece |
|---|---|---|
| **Migración** | Un script que se corre una vez y pasa los datos viejos al formato nuevo | Fase 1 |
| **Catálogo** | Una lista fija de opciones en el código. Evita que uno escriba "airbag" y otro "Air bags" | Fase 1 |
| **OAuth** | La forma en que un usuario le da permiso a tu sistema sin pasarte su contraseña | Fase 3 |
| **Access token** | La "llave" que te da ML para actuar en nombre de una cuenta. Dura 6 horas | Fase 3 |
| **Refresh token** | Sirve para pedir una llave nueva cuando vence la anterior. Se usa una sola vez y trae otro | Fase 3 |
| **Mapper** | Una función que traduce tu auto al formato de ML, o al revés | Fases 4 y 5 |
| **Cola de trabajos** | Una colección donde anotás lo pendiente, para poder reintentar si algo falla | Fase 4 |
| **Webhook** | Una URL tuya a la que ML le avisa cuando algo cambia | Fase 5 |
| **Idempotente** | Que se puede ejecutar dos veces sin romper ni duplicar nada | Fases 4 y 5 |
| **Cron** | Una tarea que corre sola cada cierto tiempo | Fase 5 |

---

## 3. Mapa de fases

| Fase | Resultado | Depende de |
|---|---|---|
| 0. Base segura | La API solo responde a usuarios del admin | Nada |
| 1. Modelo y carga | Equipamiento con un toque, datos ordenados | Fase 0 |
| 2. Demo y app de ML | Sitio publicado y aplicación aprobada | Fase 1 para mostrar algo lindo, y ML (hasta 3 días hábiles) |
| 3. Conectar ML | El botón funciona y guarda el permiso | Fase 2 |
| 4. Publicar | El auto sale en ML desde el admin | Fase 3 y un usuario de prueba habilitado por ML |
| 5. Notificaciones e importación | Lo que pasa en ML vuelve al admin | Fase 4 |
| 6. Contactos y métricas | Los interesados de ML llegan al CRM | Fase 5 |
| 7. Varios clientes | Se puede vender a más de una concesionaria | Segundo cliente |

Publicar va antes que importar porque tu usuario de prueba arranca sin avisos: primero hay que publicar para tener algo que importar.

**Cada fase termina en algo que funciona.** Si frenás después de la 1, ya tenés un sistema mejor aunque nunca conectes ML.

---

## Fase 0: base segura

**Estado: terminada el 17/12/2026.** Las contraseñas de `cd-data-prod` ya están cifradas.

**Qué vas a aprender:** la diferencia entre proteger una pantalla y proteger los datos.

| Para leer | Qué hay |
|---|---|
| `lib/auth.ts` | El login y qué datos viajan al navegador |
| `lib/session.ts` | El control que va en la primera línea de cada ruta |
| `lib/password.ts` | Cómo se cifra y se compara una contraseña |
| `lib/api-error.ts` | Cuándo se contesta 400 y cuándo 500 |
| `lib/read-json.ts` | Cómo se entera la pantalla de que algo falló |

Cambios respecto de lo que se había planeado:

- `requireSession` también busca al usuario en la base. La sesión dura 30 días, así que un empleado borrado seguía entrando hasta que venciera.
- Crear, editar y borrar empleados y sucursales quedó solo para ADMIN.
- `GET /api/gallery/getimage/[pathName]` dejaba leer cualquier archivo del servidor sin estar logueado. Está corregido.
- La primera tarea de un lead se guardaba, pero el lead no pasaba a "En gestión". También está corregido.

### El problema

`proxy.ts` protege `/admin/dashboard/*`, o sea las **pantallas**. Pero ninguna ruta de `app/api` revisa la sesión. Cualquiera que conozca la URL puede llamar a la API directo, sin pasar por el login.

Leyendo el código, hoy se puede hacer esto sin estar logueado:

| Ruta | Qué permite |
|---|---|
| `POST /api/employees` | Crear un usuario, incluso con rol ADMIN |
| `PUT /api/employees` | Cambiarle la contraseña a alguien |
| `GET /api/leads` | Ver nombres y teléfonos de clientes |
| `DELETE /api/cars/[uuid]` | Borrar un auto con sus fotos |

Además:

- Las contraseñas se guardan **sin cifrar** y se comparan con `!==` en `app/api/auth/[...nextauth]/route.ts`.
- Ese mismo archivo devuelve el usuario completo en `authorize`, con la contraseña adentro, y eso termina en la sesión del navegador.
- `POST /api/employees` hace `console.log(data)`, así que la contraseña también queda en los logs.

**Esto va antes que ML.** Con ML conectado, esta misma API va a poder publicar en la cuenta de tu cliente y va a guardar patentes y números de chasis. Y tiene que estar resuelto antes de subir la demo a Netlify.

### Pasos

**0.1. Guardar lo que está pendiente.** Hay decenas de archivos modificados sin commit. Conviene hacer ese commit primero, para poder volver atrás si algo sale mal.

**0.2. Mover la configuración de login** a `lib/auth.ts` y exportarla como `authOptions`. Las demás rutas la necesitan para leer la sesión. En `authorize`, devolver solo los datos que usa la sesión:

```ts
return {
  id: String(user._id),
  _id: String(user._id),
  name: user.name,
  surname: user.surname,
  username: user.username,
  uuid: user.uuid,
  role: user.role,
  phone: user.phone,
  email: user.email,
};
```

**0.3. Crear el control de sesión** en `lib/session.ts`:

```ts
import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

// Revisa que quien llama a la API este logueado en el admin. Va en la primera linea de cada
// ruta privada. Si no hay sesion devuelve la respuesta 401 ya armada, asi la ruta solo la retorna.
// role: si se pasa ADMIN, un empleado comun recibe 403. Se usa en la ruta de empleados.
export async function requireSession(role?: "ADMIN") {
  const session = await getServerSession(authOptions);
  const user = session?.user as { role?: string } | undefined;
  if (!user) return NextResponse.json({ msg: "UNAUTHORIZED" }, { status: 401 });
  if (role && user.role !== role) return NextResponse.json({ msg: "FORBIDDEN" }, { status: 403 });
  return null;
}
```

Y en cada ruta:

```ts
export async function DELETE(request: NextRequest, props: Props) {
  const denied = await requireSession();
  if (denied) return denied;
  // aca sigue el codigo que ya estaba
}
```

**0.4. Aplicarlo en todas las rutas**, con una sola excepción pública: `POST /api/leads/page`, que la usan `ContactForm.tsx` y `QuoteWizard.tsx`. El `GET` de esa misma ruta sí se protege, porque devuelve las consultas de los clientes. La web pública no necesita nada más: lee los autos con `lib/cars.ts`, sin pasar por la API.

**0.5. Arreglar el listado de stock.** `app/admin/dashboard/stock/page.tsx` pide `/api/cars` desde el servidor, y ese pedido no lleva la cookie de sesión: al proteger la ruta, recibiría un 401. La solución es leer directo de Mongo con `CarModel`, que además es más rápido.

**0.6. Cifrar las contraseñas** con `bcryptjs`: al crear o editar un empleado se guarda el hash, y en el login se usa `bcrypt.compare`. Un script chico convierte las que ya existen. Mientras tanto el login acepta las dos formas, para que nadie quede afuera:

```powershell
node --env-file=.env.local scripts/hash-passwords.mjs
```

Así solo muestra lo que haría. Con `--apply` al final lo escribe. **Antes de aplicarlo, fijate que ninguna versión vieja del sistema use esa misma base**: compara la contraseña sin cifrar y nadie podría entrar por ahí.

**0.7. Códigos de error de verdad.** Rutas como `PUT /api/cars/[uuid]` devuelven estado 200 aunque fallen. Pasarlas a 400, 404 o 500 según el caso.

### Listo cuando

- Abrís `/api/leads` en una ventana de incógnito y responde 401.
- El formulario de contacto de la web sigue funcionando.
- El login anda con las contraseñas convertidas.

---

## Fase 1: modelo y carga de vehículos

**Estado: terminada el 17/12/2026, con los 38 autos de `cd-data-prod` migrados y el código viejo borrado.** Falta probar la subida y el borrado de fotos con Cloudinary.

Diferencias con lo escrito abajo:

- `ml` todavía no está en el modelo. Se agrega en la fase 4, cuando haya algo que guardar ahí.
- El tipo `SEDAN5P` pasa a hatchback, porque es como la cédula llama a ese auto.
- Se sumó "Híbrido suave" a los combustibles.
- En el filtro de la web las CVT y secuenciales aparecen como "Automática".

**Qué vas a aprender:** a diseñar un modelo de datos, migrar sin perder información y mejorar una carga repetitiva.

### 1.1. Catálogo de equipamiento

Archivo nuevo: `lib/vehicle/equipment.ts`.

Hoy "Confort y seguridad" son dos campos de texto libre. Lo cambiamos por una lista fija que usa **los mismos ids que ML**. Así no hay que traducir nada al publicar.

```ts
// Equipamiento que se puede marcar en un auto. Lo usan el panel del editor, la ficha publica
// y el armado del aviso de Mercado Libre.
// El id es el mismo atributo que usa ML en la categoria de autos (MLA1744), por eso esta en ingles.
// aliases: otras formas de escribirlo. Las usa la migracion para reconocer lo cargado a mano,
// por ejemplo "camara trasera" se convierte en WITH_BACKUP_CAMERA. Van en minuscula y sin tildes.
export const EQUIPMENT = [
  { id: "HAS_ABS_BRAKES", label: "Frenos ABS", group: "Seguridad", aliases: ["abs"] },
  { id: "HAS_STABILITY_CONTROL", label: "Control de estabilidad", group: "Seguridad", aliases: ["esp"] },
  { id: "WITH_BACKUP_CAMERA", label: "Cámara de retroceso", group: "Confort", aliases: ["camara trasera"] },
  { id: "HAS_APPLE_CARPLAY", label: "Apple CarPlay", group: "Multimedia", aliases: ["carplay"] },
] as const;
```

Catálogo inicial, todos verificados contra la API de ML:

| Grupo | Ítems |
|---|---|
| **Seguridad** | ABS, control de estabilidad, airbag conductor, airbag conductor y acompañante, airbags laterales, airbags de cortina, ISOFIX, alarma, punto ciego, sensor de cambio de carril, antiniebla |
| **Confort** | Aire acondicionado, climatizador, levantavidrios eléctricos, cierre centralizado, control crucero, sensor de estacionamiento, cámara de retroceso, sensor de lluvia, sensor de luz, techo solar, techo panorámico, asientos eléctricos, asientos calefaccionados, tapizado de cuero, de semicuero y de tela |
| **Multimedia** | Bluetooth, USB, GPS, CarPlay, Android Auto, pantalla táctil, computadora de a bordo, comandos en el volante |
| **Exterior** | Llantas de aleación, faros LED, luces diurnas LED, portaequipaje, tapa de caja, estribos |

ML tiene 326 atributos en esta categoría, pero muchos no le sirven a un vendedor. Mejor empezar con unos 40 y sumar si hacen falta.

### 1.2. Modelo del vehículo

Archivo: `app/models/car.ts`. **Los campos que ya existen conservan su nombre** (`gas`, `gearbox`, `motor`, `modelName`), porque los usan el stock, los presupuestos y la web.

| Campo | Cambio | Para qué |
|---|---|---|
| `version` | Nuevo, texto | Por ejemplo "XEI 2.0". ML la exige |
| `condition` | Nuevo, `NEW` o `USED` | Hoy se adivina por los kilómetros |
| `color` | Nuevo, de la lista de ML | Ficha y búsqueda |
| `gas` | Suma opciones | Nafta/GNC, híbrido, eléctrico |
| `gearbox` | Suma opciones | CVT, semiautomática, secuencial |
| `type` | Se emprolija | "Descapotable" y "Convertible" son lo mismo: queda uno |
| `equipment` | Nuevo, lista de ids | Reemplaza Confort y seguridad |
| `extras` | Nuevo, lista de textos | Lo que no está en el catálogo |
| `vtvExpires` | Nuevo, `"2027-03"` | Reemplaza `VTVExpDate` |
| `serviceKm`, `serviceDate` | Nuevos | Separan `lastestService`, que mezclaba km y fecha |
| `batteryDate` | Nuevo, `"2024-08"` | Reemplaza `battery` |
| `generalCondition` | De texto a opciones | Excelente, Muy bueno, Bueno, Con detalles |
| `acceptsTradeIn`, `financing`, `downPayment` | Nuevos | Permuta, financiación y anticipo |
| `licensePlate`, `vinLast6`, `internalNotes` | Nuevos, **internos** | ML pide patente y chasis para verificar el auto |
| `ml` | Nuevo, objeto | Estado del aviso. Se usa desde la fase 4 |

Dos decisiones para entender:

- **Las fechas son texto `"2027-03"` y no `Date`.** Alcanza con el mes. Un `Date` a medianoche UTC en Argentina cae el día anterior, así que "marzo" se mostraría como "febrero". Este formato además se ordena bien alfabéticamente.
- **Los campos nuevos van sueltos y no agrupados en objetos.** En la primera propuesta había puesto cosas como `vtv: { has, expires }`. Mirando `fields.ts`, el editor trabaja con una clave simple por dato, así que agruparlos obligaría a reescribirlo sin ganar nada.

**Cuidado en desarrollo:** el servidor guarda el modelo en memoria. Después de cambiar el esquema hay que reiniciarlo; si no, Mongoose descarta los campos nuevos sin avisar. Ya pasó con `order`, y quedó explicado en `carimage.ts`.

### 1.3. Textos en un solo lugar

Archivo nuevo: `lib/vehicle/options.ts`. Los nombres de las opciones ("AUTOMATIC" se muestra "Automática") están repetidos en `lib/cars.ts`, `fields.ts`, `CarList.tsx`, `Budget.tsx`, `CreateBudgetDownload.tsx` y `QuoteWizard.tsx`. Si agregamos "Híbrido" sin unificarlos, en el presupuesto aparecería vacío.

```ts
// Combustibles. value es lo que se guarda en la base, label lo que se muestra y mlId el valor
// que espera Mercado Libre en el atributo FUEL_TYPE.
export const FUELS = [
  { value: "NAFTA", label: "Nafta", mlId: "64364" },
  { value: "DIESEL", label: "Diésel", mlId: "60406" },
  { value: "GNC", label: "GNC", mlId: "372596" },
  { value: "NAFTA_GNC", label: "Nafta y GNC", mlId: "372593" },
  { value: "HYBRID", label: "Híbrido", mlId: "61257" },
  { value: "ELECTRIC", label: "Eléctrico", mlId: "403613" },
] as const;
```

Marcas: de las 50 que hay en `carBrands.ts`, dos se escriben distinto en ML ("Citroën" y "MINI") y cuatro son de motos y no están en la categoría de autos (Harley Davidson, KTM, Benelli y Yamaha). Este plan cubre **autos y camionetas**. Las motos van en otra categoría de ML.

### 1.4. Migración

Archivo nuevo: `scripts/migrate-vehicles.ts`. Se corre a mano, una vez:

```powershell
npx tsx --env-file=.env.local scripts/migrate-vehicles.ts
```

Reglas para que sea segura:

1. **Copia de la base antes de empezar.**
2. **Por defecto solo muestra** lo que haría. Para escribir hay que agregar `--apply`.
3. **No borra nada.** Los campos y la colección viejos quedan hasta que revises el resultado.
4. **Se puede correr dos veces** y da lo mismo.

Qué convierte:

| Antes | Después |
|---|---|
| Ítem "Camara trasera: Si" | `equipment: ["WITH_BACKUP_CAMERA"]` |
| Ítem "Cubre alfombra: Goma" (no está en el catálogo) | `extras: ["Cubre alfombra: Goma"]` |
| Ítem "Alarma: No" | No se marca |
| VTV "Mayo 2027" | `vtvExpires: "2027-05"` |
| Batería "20/10/2024" | `batteryDate: "2024-10"` |
| Service "20.000" | `serviceKm: 20000` |
| Algo que no se entiende | Se agrega a `internalNotes`, para no perderlo |

La migración tiene que buscar los ítems **por `_id` y por `uuid`**, por el error que se explica en 1.7.

### 1.5. API

En `PUT /api/cars/[uuid]` hoy se guarda todo lo que manda el navegador. Hay que aceptar **solo una lista de campos editables**, por dos motivos:

- nadie puede escribir un campo que no corresponde;
- el editor manda el auto completo, como estaba cuando lo abriste. Si mientras tanto cambió el estado del aviso de ML, al guardar lo pisarías con el dato viejo.

### 1.6. Pantalla de carga

Archivos: `fields.ts`, `VehicleEditor.tsx`, `FieldEditor.tsx` y uno nuevo, `EquipmentPanel.tsx`. Se mantiene la idea actual de editar sobre la ficha.

| Hoy | Después |
|---|---|
| Escribir dato y valor por cada ítem | Panel con grupos y buscador: **un toque por ítem** |
| El equipamiento se guarda al instante y el resto no | Todo con el mismo botón **Guardar** |
| Fechas escritas a mano | Dos selectores, mes y año |
| Estado del auto mezcla papeles, service y desgaste | Se separa en **Historial y papeles** y **Estado de la unidad** |
| Un 0 km pide dueños y neumáticos | Con condición 0 km esas secciones se ocultan |
| Cada auto arranca de cero | **Copiar equipamiento de otro auto**, sugiriendo misma marca y modelo |

Secciones finales: Datos principales, Ficha técnica, Equipamiento, Historial y papeles, Estado de la unidad, Interno (con un aviso de que no se publica) y Descripción.

Son dos selectores y no `<input type="month">` porque ese control no funciona igual en todos los navegadores.

### 1.7. Web pública

Archivos: `lib/cars.ts` y `app/(home)/vehicles/[uuid]/page.tsx`. Se muestra el equipamiento agrupado, y se arreglan dos errores que ya existen:

- **El equipamiento no aparece en la web.** El editor lo guarda con el `_id` del auto ([VehicleEditor.tsx:259](../components/admin/dashboard/vehicle/VehicleEditor.tsx)) y la web lo busca por `uuid` ([lib/cars.ts:85](../lib/cars.ts)). Al quedar dentro del auto, el problema desaparece.
- **Las fotos ignoran el orden que elegís.** El editor guarda la posición en `order`, pero la web ordena por fecha de subida ([lib/cars.ts:84](../lib/cars.ts)). Hay que ordenar por `order` y después por fecha.

`toPublic` ya elige uno por uno los campos que salen a la web. **Nunca hay que devolver el auto entero**, porque ahora tiene patente, chasis y notas internas.

### 1.8. Limpieza

Hecha el 17/12/2026. Se borraron `AddProductForm.tsx`, `EditProductForm.tsx`, `ImageGallery.tsx`, sus tres esquemas en `app/schemas`, el modelo `confortsecurity.ts` y las rutas `api/cars/confort`. Ninguna pantalla los usaba.

La base no se tocó: los campos viejos de cada auto y la colección `car_confortsecurities` siguen ahí, y `scripts/migrate-vehicles.ts` los sabe leer.

### Pruebas

El proyecto no tiene tests. Conviene sumar `vitest` solo para las funciones que traducen datos, que son las más fáciles de romper sin darse cuenta:

```ts
it("entiende las fechas escritas a mano", () => {
  expect(parseMonth("Mayo 2027")).toBe("2027-05");
  expect(parseMonth("20/10/2024")).toBe("2024-10");
  expect(parseMonth("cuando venza")).toBeNull();
});
```

### Listo cuando

- Cargás un auto con 15 ítems de equipamiento en 15 toques.
- Ese equipamiento se ve en la web, agrupado.
- Los autos viejos conservan toda su información.
- El presupuesto y el filtro del stock muestran bien los combustibles y cajas nuevos.

---

## Fase 2: demo en Netlify y aplicación de ML

**Qué vas a aprender:** variables de entorno y cómo se registra un sistema en una plataforma externa.

### 2.1. Publicar la demo

Con la fase 0 terminada. Variables a cargar en Netlify: `MONGO_URL`, `NEXTAUTH_URL` (la dirección de Netlify), `NEXTAUTH_SECRET` y `CLOUDINARY_SECRET`. Usá **una base aparte para la demo**, con autos inventados.

Para cargarla está `scripts/seed-demo.ts`. Lee la dirección y las contraseñas de un archivo `.env.demo.local`, crea dos usuarios (`admin` y `vendedora`), sucursales, 12 autos, leads y consultas. Solo escribe en una base que tenga `demo` en el nombre, y con `--apply --reset` la deja como nueva.

### 2.2. Crear la aplicación

En el [DevCenter](https://developers.mercadolibre.com.ar/devcenter/), en **Mis aplicaciones**, **Crear nueva aplicación**. La revisan en hasta 3 días hábiles y, si la rechazan, no dicen por qué. Completala con detalle.

| Campo | Qué poner |
|---|---|
| Propósito | Negocios |
| Descripción | Qué hace el sistema, en hasta 200 caracteres |
| Enlace de demostración | Tu sitio en Netlify |
| Redirect URI | `https://TU-DEMO.netlify.app/api/ml/oauth/callback` |
| Permisos | Lectura y escritura. Publicación y sincronización. Comunicación pre y postventa (para los contactos). Métricas del negocio (para las visitas) |
| Tópicos | `items` y `VIS Leads`. **No marcar Questions**: duplicaría los contactos |
| URL de notificaciones | `https://TU-DEMO.netlify.app/api/ml/notifications` |

ML recomienda que la cuenta dueña sea la definitiva, porque después es difícil transferirla.

### 2.3. Usuarios de prueba

ML no tiene un ambiente aparte para probar, y pide **no usar cuentas personales**. Cuando tengas tu primer token (fase 3):

1. Creás un usuario vendedor y uno comprador con `POST /users/test_user`. Guardá usuario y contraseña en el momento, porque ML no los vuelve a mostrar.
2. Le pedís a [Soporte para Integradores](https://developers.mercadolibre.com.ar/) que active al vendedor **como vehículos, con un paquete de publicación**. Sin eso no puede publicar autos.

Se borran a los 60 días sin uso y podés tener hasta 10.

### Listo cuando

- La demo funciona en Netlify.
- La aplicación aparece en la pestaña **Producción** del DevCenter.

---

## Fase 3: botón Conectar Mercado Libre

**Qué vas a aprender:** OAuth de punta a punta y cómo guardar secretos.

### El recorrido

```
1. La concesionaria aprieta Conectar en tu admin
2. Tu sistema la manda a ML con tu App ID
3. Inicia sesión EN ML y acepta
4. ML la devuelve a tu sistema con un código de un solo uso
5. Tu servidor cambia ese código, más tu clave secreta, por los tokens
6. Guardás los tokens cifrados
```

El código pasa por el navegador, pero solo no sirve para nada: hace falta también la clave secreta, que nunca sale de tu servidor. Por eso el paso 5 va en el backend.

### Archivos

| Archivo | Qué hace |
|---|---|
| `app/models/mlaccount.ts` | La cuenta conectada y sus tokens |
| `lib/ml/crypto.ts` | Cifra y descifra los tokens |
| `lib/ml/client.ts` | Única puerta para llamar a ML |
| `app/api/ml/oauth/start/route.ts` | Manda al usuario a ML |
| `app/api/ml/oauth/callback/route.ts` | Lo recibe cuando vuelve |
| `app/admin/dashboard/mercadolibre/page.tsx` | Botón, estado y datos de la cuenta |

Variables nuevas: `ML_APP_ID`, `ML_APP_SECRET`, `ML_REDIRECT_URI` y `ML_TOKEN_KEY` (32 bytes al azar, para cifrar). **Ninguna lleva el prefijo `NEXT_PUBLIC_`**, porque eso las mandaría al navegador.

### Las dos protecciones

- **`state`**: un texto al azar que mandás en el paso 2 y comparás en el 4. Evita que alguien te haga conectar una cuenta ajena.
- **PKCE**: otro texto al azar. Mandás su huella al principio y el original al final, así un código robado no sirve.

Los dos se guardan en cookies `httpOnly` que duran unos minutos. Las dos rutas, además, exigen sesión de ADMIN.

### La parte difícil: renovar el token

El access token dura 6 horas. El refresh token **sirve una sola vez**. Si dos procesos renuevan a la vez, el segundo usa uno ya gastado y falla, y el cliente podría tener que conectar de nuevo. Se resuelve con un candado en la base:

```ts
// Devuelve un access token que sirva. Si esta por vencer lo renueva antes.
// Lo llama client.ts antes de cada pedido a Mercado Libre.
export async function getAccessToken(attempt = 0): Promise<string> {
  const acc = await MlAccountModel.findOne();
  if (!acc) throw new Error("ML_NOT_CONNECTED");

  // Cinco minutos de margen, para que no venza en la mitad de un pedido largo.
  if (acc.expiresAt.getTime() - Date.now() > 5 * 60_000) return decrypt(acc.accessToken);

  // El candado: esta actualizacion solo le sale bien a un proceso. Mongo la hace de una sola vez,
  // asi que dos no pueden tomarlo juntos. Vence a los 30 segundos por si el proceso se corta.
  const now = new Date();
  const locked = await MlAccountModel.findOneAndUpdate(
    {
      _id: acc._id,
      accessToken: acc.accessToken,
      $or: [{ refreshLockUntil: null }, { refreshLockUntil: { $lt: now } }],
    },
    { refreshLockUntil: new Date(now.getTime() + 30_000) }
  );

  // Otro proceso lo esta renovando. Se espera un poco y se lee el token nuevo.
  if (!locked) {
    if (attempt >= 5) throw new Error("ML_REFRESH_BUSY");
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return getAccessToken(attempt + 1);
  }

  const fresh = await refreshWithMl(decrypt(acc.refreshToken));
  await MlAccountModel.updateOne(
    { _id: acc._id },
    {
      accessToken: encrypt(fresh.access_token),
      refreshToken: encrypt(fresh.refresh_token),
      expiresAt: new Date(Date.now() + fresh.expires_in * 1000),
      refreshLockUntil: null,
    }
  );
  return fresh.access_token;
}
```

### Errores que hay que mostrar bien

| ML responde | Qué pasó | Qué ve el usuario |
|---|---|---|
| `invalid_operator_user_id` | Entró un empleado | "Conectá con la cuenta principal de la concesionaria" |
| `invalid_grant` | Permiso vencido o revocado | "Se cortó la conexión. Volvé a conectar" |
| `429` | Demasiados pedidos | Nada: se espera y se reintenta |

### Listo cuando

- Conectás un usuario de prueba y la pantalla muestra su nombre.
- En la base los tokens no se pueden leer.
- A las 6 horas sigue funcionando sin volver a conectar.

---

## Fase 4: publicar desde el admin

**Qué vas a aprender:** traducir entre dos sistemas y manejar fallas de un servicio ajeno.

### 4.1. El mapper

Archivo nuevo: `lib/ml/to-item.ts`. Una función que recibe tu auto y devuelve el aviso. No llama a la base ni a internet, y por eso es fácil de probar.

```ts
// Arma el aviso de Mercado Libre a partir de un auto nuestro.
// branch trae la ubicacion y el WhatsApp de la sucursal. photos son las urls ya ordenadas.
export function toMlItem(car: ICar, branch: IBranch, photos: string[]) {
  return {
    title: mlTitle(car),
    category_id: "MLA1744",
    price: car.price,
    currency_id: car.currency,
    available_quantity: 1,
    buying_mode: "classified",
    listing_type_id: "silver",
    condition: car.condition === "NEW" ? "new" : "used",
    channels: ["marketplace"],
    // El uuid viaja en el aviso. Sirve para encontrarlo si se corta la conexion
    // justo despues de crearlo y no llegamos a guardar su id.
    seller_custom_field: car.uuid,
    pictures: photos.slice(0, 25).map((source) => ({ source })),
    location: {
      address_line: branch.address,
      neighborhood: { id: branch.mlNeighborhoodId },
    },
    seller_contact: {
      contact: branch.branchName,
      country_code2: "54",
      phone2: branch.whatsapp,
    },
    attributes: mlAttributes(car),
  };
}
```

| Regla de ML | Cómo se resuelve |
|---|---|
| Título de hasta 60 caracteres | Se arma con marca, modelo, versión y puertas |
| Versión, combustible, puertas, km y año obligatorios | Se revisan antes de enviar |
| Al menos 1 foto, hasta 25, de 500 a 1920 px, JPG o PNG | Cloudinary las convierte cambiando la URL |
| WhatsApp obligatorio para concesionarias desde el 01/10/2026 | Se guarda por sucursal, solo números y sin el 54. Por ejemplo `93420000000` |
| La ubicación es el id del barrio o la ciudad, no de la provincia | Se elige una vez por sucursal, con las listas de ML |
| Descripción aparte, en texto plano y sin teléfonos ni links | Segundo pedido, después de crear el aviso |

`app/models/branch.ts` suma `whatsapp`, `mlNeighborhoodId` y `mlCityId`.

### 4.2. Validar antes de publicar

`POST /items/validate` revisa el aviso **sin publicarlo ni gastar cupo**. Responde 204 si está bien, o la lista de errores. Dos controles antes de habilitar el botón:

1. El nuestro, inmediato: "Falta la versión", "Falta el WhatsApp de la sucursal".
2. El de ML, al confirmar.

El cupo del cliente se consulta en `/users/{id}/classifieds_promotion_packs`. El paquete lo contrata la concesionaria con ML; no se puede comprar desde el sistema.

### 4.3. La cola

Colección nueva: `ml_jobs`. **Guardar el auto nunca depende de ML:**

```
Guardar ──► se guarda el auto ──► se anota un trabajo ──► "Guardado"
                                         │
                                         ▼
                                se envía a ML aparte
                                 ├─ salió bien: queda Activo
                                 └─ falló: se reintenta
```

Si el error es pasajero (429 o 5xx) se reintenta a los 1, 5 y 30 minutos. Si es un dato mal cargado (400) **no se reintenta**, porque va a fallar siempre: se muestra el error para corregirlo.

**Para no publicar dos veces:** si se corta después de crear el aviso y antes de guardar su id, el reintento primero busca en la cuenta un aviso con ese `uuid` (`/users/{id}/items/search?sku=`).

### 4.4. Estados

| En el admin | En ML | Por qué |
|---|---|---|
| Disponible, Oportunidad | `active` | |
| Reservado | `paused` | Se puede volver a activar |
| Vendido | `closed` | **No se reabre**, por eso pide confirmación |
| Oculto en la web | No cambia | La web y ML son independientes |
| Auto eliminado | `closed` | No queda un aviso huérfano |

### 4.5. Pantalla

Una tarjeta **Mercado Libre** en el editor, con:

- el interruptor para publicar;
- la lista de lo que falta;
- el estado (En proceso, Activo, Pausado, Finalizado, Error) y el link al aviso;
- cuántas publicaciones quedan en el paquete.

### Listo cuando

- Publicás con el usuario de prueba, cambiás el precio y se actualiza en ML.
- Con ML desconectado, el auto se guarda igual.
- Reintentar un envío no crea dos avisos.

En las pruebas el título tiene que ser "Item de Prueba - Por favor, NO OFERTAR", y nunca usar `gold` ni `gold_premium`.

---

## Fase 5: notificaciones e importación

**Qué vas a aprender:** webhooks, tareas programadas y cómo evitar bucles.

### 5.1. Recibir avisos

Archivo nuevo: `app/api/ml/notifications/route.ts`. ML exige un 200 en **menos de 500 milisegundos**; si tardás seguido, desactiva el tópico. Por eso se responde primero y se trabaja después:

```ts
// Mercado Libre llama aca cada vez que cambia un aviso o aparece un interesado.
// Es una ruta publica: la llama ML, que no tiene sesion en el admin.
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);

  // after corre cuando la respuesta ya salio, asi Mongo no nos hace pasar de los 500 ms.
  after(async () => {
    if (!body || String(body.application_id) !== process.env.ML_APP_ID) return;
    await saveEvent(body);
    await processEvent(body);
  });

  return new NextResponse(null, { status: 200 });
}
```

**No hay que confiar en el contenido.** El aviso solo dice "cambió el ítem X", y cualquiera podría mandar uno falso. El dato real siempre se pide a ML con nuestro token.

### 5.2. Evitar el bucle

Vos cambiás el precio, ML te avisa que cambió, tu sistema lo toma como novedad y lo vuelve a mandar. Y así sin fin.

Se corta guardando en `ml.lastHash` una huella de lo último que enviamos. Si lo que llega tiene la misma huella, es el eco de nuestro propio cambio y se ignora.

### 5.3. Red de seguridad

Hay una falla posible: respondiste 200 pero el servidor se cortó antes de guardar. Para ML quedó entregado, y **no lo vas a encontrar en `missed_feeds`**, que solo guarda lo que no respondiste con 200 y por 2 días.

Por eso hace falta un repaso periódico. Archivo nuevo `netlify/functions/ml-tick.mts`:

```ts
import type { Config } from "@netlify/functions";

// Corre sola cada 10 minutos en Netlify. Solo despierta a la ruta tick, que es la que hace
// el trabajo. Asi la logica queda en la app y se puede probar a mano en desarrollo.
export default async () => {
  await fetch(`${process.env.URL}/api/ml/tick`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
};

export const config: Config = { schedule: "*/10 * * * *" };
```

En cada vuelta se procesa una tanda chica, porque el límite es de 30 segundos:

1. trabajos pendientes de la cola;
2. notificaciones perdidas (`missed_feeds`; para `items` hay que agregar `site_id=MLA`);
3. un grupo de avisos, comparando ML con nuestra base. Así se revisan todos a lo largo del día.

### 5.4. Importar

El camino inverso: `lib/ml/from-item.ts`.

1. Se piden los avisos del vendedor: `/users/{id}/items/search`.
2. Se trae el detalle de a 20: `/items/bulk?ids=` (el anterior, `/items?ids=`, está en retirada).
3. Se busca si ya existe ese auto: primero por patente, después por marca, modelo, año y km.
4. La persona decide: **Vincular**, **Importar** o **Ignorar**.
5. Las fotos se copian a Cloudinary en una *background function* de Netlify, que puede correr hasta 15 minutos.

**Vincular nunca se hace solo**, porque dos autos iguales en el salón son algo normal.

Para los avisos nuevos hechos directo en ML, un interruptor: "Sumar a la web lo que se publique en ML".

### 5.5. Quién gana

| Dato | Si cambia en el admin | Si cambia en ML |
|---|---|---|
| Precio | Va a ML | Vuelve al admin |
| Estado | Va a ML | Vuelve al admin |
| Todo lo demás | Va a ML | Se avisa que hay una diferencia, no se pisa |

Un aviso **vencido no marca el auto como vendido**: sigue en la web y el admin ofrece republicarlo.

### Listo cuando

- Cambiás el precio en ML y al rato cambia en el admin, una sola vez.
- La misma notificación dos veces no duplica nada.
- Importar dos veces no crea autos repetidos.

---

## Fase 6: contactos y métricas

**Qué vas a aprender:** a integrar datos incompletos.

ML avisa cuando alguien toca WhatsApp, llama, pregunta o pide una reserva. El detalle está en `/vis/leads/{id}`, salvo `contact_request` y `reservation`, que van por `/leads/{id}/details`.

**El problema:** si la persona no inició sesión en ML, no vienen ni el nombre ni el teléfono. Y `app/models/lead.ts` exige nombre, apellido, teléfono y empleado asignado.

La solución es separar:

- **Con datos de contacto:** crea un lead con origen Mercado Libre, vinculado al auto y sin empleado asignado. Hay que aflojar los campos obligatorios del modelo.
- **Sin datos:** solo suma a las estadísticas del auto.

Se guarda el id del contacto de ML con un índice único, para no repetirlo.

Como repaso, la vuelta del cron consulta `/vis/users/{id}/leads/buyers`, que devuelve los últimos 7 días.

**Métricas por auto:** visitas, toques en WhatsApp y en Ver teléfono. Sirven para responder la pregunta de toda concesionaria: qué auto interesa y cuál no.

### Listo cuando

- El usuario comprador de prueba contacta y aparece en el CRM, una sola vez.

---

## Fase 7: varios clientes

**Qué vas a aprender:** la diferencia entre un sitio y un producto.

### 7.1. Lo que hoy está fijo

| Dónde | Qué tiene | Cambio |
|---|---|---|
| `lib/site.ts` | Nombre, teléfono, sucursales y tasas | A la base, con una pantalla de configuración |
| Rutas de galería y de autos | Tu cuenta de Cloudinary escrita en el código | A variables de entorno |

### 7.2. El hub de ML

Una aplicación de ML tiene **una sola** URL de notificaciones, y cada usuario puede crear hasta 5 aplicaciones. Con un sitio por cliente, hace falta un intermediario:

```
                  ┌──────► Concesionaria A
  ML ──► HUB ─────┤
                  └──────► Concesionaria B
```

El hub es un sitio chico que:

1. recibe todas las notificaciones y las reenvía según el usuario de ML, firmadas;
2. recibe el regreso de OAuth y lo manda al sitio correcto;
3. **guarda la clave secreta de ML**, así no queda copiada en el sitio de cada cliente.

Con un solo cliente no hace falta. Para que sumarlo sea fácil, en las fases anteriores todo pasa por `lib/ml/client.ts`.

### 7.3. Programa de partners

No es obligatorio para funcionar. En Argentina piden que tus clientes facturen 1,5 millones de dólares por mes en ML.

---

## Decisiones tomadas

Las elegí con este criterio. Si alguna no te cierra, se cambia antes de empezar su fase.

| Decisión | Alternativa que descarté |
|---|---|
| El admin manda | ML manda: la web se vaciaría al vencer el paquete |
| Catálogo fijo más extras | Editable desde el admin: más trabajo y vuelve el desorden |
| Solo autos y camionetas | Motos: otra categoría y otros atributos |
| Conservar los nombres de los campos | Renombrar todo: rompe stock y presupuestos |
| Reservado pausa el aviso | Dejarlo activo: siguen llamando por un auto reservado |
| Un sitio por cliente | Todos en uno: obliga a rehacer toda la app |

---

## Lo que falta confirmar

Esto no lo pude verificar. Se prueba cuando tengas la aplicación de ML:

- **Equipamiento "oculto".** ML marca así a unos 25 de los ítems del catálogo, como ISOFIX, CarPlay o control crucero. Hay que ver con `/items/validate` si los acepta.
- **Cuánto dura un aviso.** La documentación da un ejemplo de 180 días para autos, pero es de Chile y en el texto dice "xx días". El dato real viene en `stop_time`.
- **Republicar un aviso vencido.** No encontré la página específica para vehículos.
- **Formato de la patente.** La documentación muestra un ejemplo confuso. Se prueba con validate.
- **Buscar por `uuid`** (`seller_custom_field`) en avisos de vehículos.
- **Límites de una aplicación de prueba.** La guía no los menciona.
- **Costos de Netlify.** Revisar el plan según cuánto corran las funciones.

---

## Fuentes

Mercado Libre:

- [Crea una aplicación](https://developers.mercadolibre.com.ar/es_ar/crea-una-aplicacion-en-mercado-libre-es)
- [Permisos funcionales](https://developers.mercadolibre.com.ar/es_ar/permisos-funcionales)
- [Autenticación y autorización](https://developers.mercadolibre.com.ar/es_ar/autenticacion-y-autorizacion)
- [Realiza pruebas](https://developers.mercadolibre.com.ar/es_ar/realiza-pruebas)
- [Validador de publicaciones](https://developers.mercadolibre.com.ar/es_ar/validador-de-publicaciones)
- [Publica vehículos](https://developers.mercadolibre.com.ar/es_ar/publica-vehiculos)
- [Sincroniza publicaciones](https://developers.mercadolibre.com.ar/es_ar/vehiculos-sincroniza-publicaciones)
- [Gestiona paquetes](https://developers.mercadolibre.com.ar/es_ar/vehiculos-gestiona-paquetes)
- [Localiza vehículos](https://developers.mercadolibre.com.ar/es_ar/localizacion-de-vehiculos)
- [Imágenes](https://developers.mercadolibre.com.ar/es_ar/trabajar-con-imagenes)
- [Notificaciones](https://developers.mercadolibre.com.ar/es_ar/productos-recibe-notificaciones)
- [Personas interesadas](https://developers.mercadolibre.com.ar/es_ar/persona-interesadas)
- [Ítems y búsquedas](https://developers.mercadolibre.com.ar/es_ar/items-y-busquedas)
- [Atributos de autos, en vivo](https://api.mercadolibre.com/categories/MLA1744/attributes)

Netlify:

- [Next.js](https://docs.netlify.com/frameworks/next-js/overview)
- [Scheduled functions](https://docs.netlify.com/build/functions/scheduled-functions/)
- [Background functions](https://docs.netlify.com/build/functions/background-functions/)

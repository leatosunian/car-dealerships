# Ribera: sistema para concesionarias de autos

Sitio público y panel de administración para una concesionaria. El vendedor carga un auto una sola vez y aparece en la web, y las consultas que llegan desde el sitio se siguen en el panel hasta la venta.

"Ribera Automotores" es una marca inventada para mostrar el producto.

**Estado:** en desarrollo. La demo online está en preparación, y lo próximo es la integración con Mercado Libre.

## Qué hace

**Sitio público**

- Stock con búsqueda y filtros, y una ficha por vehículo con galería, equipamiento e informe de revisión.
- Cotizador paso a paso para quien quiere vender su usado.
- Simulador de financiación a tasa fija y UVA, con el costo financiero total.

**Panel de administración**

- Carga de vehículos sobre la misma ficha que ve el cliente: se toca un dato y se edita ahí. En el celular el editor es una hoja que sube desde abajo.
- Fotos con portada, orden y achicado en el navegador antes de subirlas.
- Leads por etapas, desde Pendiente hasta Vendido o Perdido, con tareas y vehículos de interés.
- Presupuestos que se descargan en PDF.
- Dos roles: solo el administrador gestiona empleados y sucursales.

## Tecnologías

| Parte | Qué usa |
|---|---|
| Aplicación | Next.js 16 (App Router), React 19 y TypeScript |
| Datos | MongoDB con Mongoose |
| Login | NextAuth con usuario y contraseña, y bcrypt |
| Imágenes | Cloudinary |
| Interfaz | Tailwind CSS, Radix UI y Framer Motion |
| Pruebas | Vitest |

## Decisiones técnicas

**La API se protege sola.** `proxy.ts` cuida las pantallas del panel, pero no las rutas de `/api`. Por eso cada ruta privada empieza con `requireSession` ([lib/session.ts](lib/session.ts)), que además busca al usuario en la base: si lo borran o le cambian el rol, se nota en el momento y no cuando vence la sesión.

**Los datos internos no llegan a la web.** La patente, el chasis y las notas internas viven en el mismo documento que el precio. La función que arma la ficha pública ([lib/cars.ts](lib/cars.ts)) copia los campos permitidos de a uno, así un campo nuevo queda privado mientras nadie lo agregue.

**El equipamiento es un catálogo, no texto libre.** Son 42 opciones que se marcan con un toque ([lib/vehicle/equipment.ts](lib/vehicle/equipment.ts)) y usan los mismos identificadores que Mercado Libre, para no tener que traducirlas al publicar. Lo que no está en la lista se agrega como extra.

**Las migraciones se simulan primero.** El script que pasó los autos al modelo nuevo ([scripts/migrate-vehicles.ts](scripts/migrate-vehicles.ts)) muestra los cambios sin escribir nada. Con `--apply` guarda una copia y recién después actualiza, y se puede correr dos veces sin efectos. La conversión está separada del acceso a la base para poder probarla.

Hay más detalle en [cómo se protegió el panel](docs/fase-0-antes-y-despues.md) y en el [plan de vehículos y Mercado Libre](docs/plan-vehiculos-y-mercadolibre.md).

## Cómo correrlo

Hace falta Node 22.12 o superior, una base de MongoDB y una cuenta de Cloudinary.

```bash
git clone https://github.com/leatosunian/car-dealerships.git
cd car-dealerships
npm install
```

Creá un archivo `.env.local` en la raíz:

```bash
MONGO_URL=mongodb://127.0.0.1:27017/cd-demo
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=un-texto-largo-al-azar
CLOUDINARY_SECRET=el-api-secret-de-tu-cuenta
DEMO_ADMIN_PASSWORD=al-menos-10-caracteres
DEMO_SELLER_PASSWORD=al-menos-10-caracteres
```

Cargá los datos de ejemplo y levantá el proyecto:

```bash
npx tsx --env-file=.env.local scripts/seed-demo.ts --apply
npm run dev
```

El sitio queda en `http://localhost:3000` y el panel en `http://localhost:3000/admin/login`. Se entra con los usuarios `admin` y `vendedora`, y las contraseñas que pusiste en el archivo.

- Por seguridad, el script de ejemplo solo escribe en una base que tenga `demo` en el nombre. Con `--reset` borra lo que haya y vuelve a cargar todo.
- El `cloud_name` y la `api_key` de Cloudinary están escritos en las rutas de `app/api`. Para subir fotos a otra cuenta hay que cambiarlos ahí.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Versión de producción |
| `npm test` | Pruebas del modelo de vehículos y la migración |
| `npm run lint` | Revisión con ESLint |

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `app/(home)` | Páginas del sitio público |
| `app/admin` | Páginas del panel |
| `app/api` | Rutas de la API |
| `app/models` | Modelos de Mongoose |
| `components/site` y `components/admin` | Componentes de cada parte |
| `lib` | Sesión, acceso a datos y reglas de vehículos |
| `scripts` | Migraciones de la base y datos de ejemplo |
| `docs` | Plan y explicación de los cambios |

## Próximos pasos

- [x] Protección de la API y contraseñas cifradas
- [x] Modelo de vehículos nuevo y carga rediseñada
- [ ] Demo online
- [ ] Conexión con Mercado Libre por OAuth
- [ ] Publicar y sincronizar avisos desde el panel

## Autor

Leandro Tosunian, desarrollador full stack. [GitHub](https://github.com/leatosunian)

El código está publicado como parte de mi portfolio y no tiene licencia de uso.

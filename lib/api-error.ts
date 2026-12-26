import { NextResponse } from "next/server";

// Respuesta de error de las rutas de la API. Antes cada catch contestaba con estado 200 y el
// error quedaba solo en el texto, asi que las pantallas creian que habia salido todo bien.
// msg: el codigo que ya usaba cada ruta, por ejemplo "ERROR_EDIT_CAR".
// Si lo que fallo son los datos que mandaron (falta un campo obligatorio o un id mal escrito)
// contesta 400. Cualquier otra cosa, por ejemplo que se corto la conexion con Mongo, es 500.
export function fail(msg: string, error: unknown) {
  const name = error instanceof Error ? error.name : "";
  const badData = name === "ValidationError" || name === "CastError";
  console.error(msg, error instanceof Error ? error.message : error);
  return NextResponse.json({ msg }, { status: badData ? 400 : 500 });
}

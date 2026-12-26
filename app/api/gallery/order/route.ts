import CarImageModel from "@/app/models/carimage";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// Guarda el orden de la galeria de un vehiculo. Lo llama el gestor de fotos del editor
// cada vez que mueven una foto.
// Recibe carID (el uuid del vehiculo) y uuids, la lista de fotos en el orden nuevo.
// Por ejemplo uuids ["b", "a", "c"] deja b con order 0, a con 1 y c con 2.
// El filtro por carID es para que no se pueda reordenar fotos de otro auto mandando sus uuids.
export async function PUT(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  try {
    const { carID, uuids } = await request.json();
    if (!carID || !Array.isArray(uuids)) {
      return NextResponse.json({ msg: "MISSING_FIELDS" }, { status: 400 });
    }
    await CarImageModel.bulkWrite(
      uuids.map((uuid: string, i: number) => ({
        updateOne: { filter: { uuid, carID }, update: { $set: { order: i } } },
      }))
    );
    return NextResponse.json({ msg: "ORDER_SAVED" });
  } catch (error) {
    return fail("ERROR_SAVE_ORDER", error);
  }
}

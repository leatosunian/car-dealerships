import CarImageModel from "@/app/models/carimage";
import CarModel from "@/app/models/car";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// Pone una foto de la galeria como portada del vehiculo. Lo usa el boton "Usar de portada"
// del gestor de fotos del editor.
// La portada vive en el propio auto (imagePath e imagePublicID) y la galeria en car_images,
// asi que no se copia: se intercambian. La foto elegida pasa al auto y la portada vieja ocupa
// su lugar en la galeria. Nada se borra de Cloudinary, por eso no se usa /api/gallery/thumbnail,
// que destruye la portada anterior al reemplazarla.
// Si el auto todavia no tenia portada, la foto se mueve y su fila de galeria se elimina.
// Recibe carID (uuid del vehiculo) e imageUUID (uuid de la foto de la galeria).
export async function PUT(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  try {
    const { carID, imageUUID } = await request.json();
    const car = await CarModel.findOne({ uuid: carID });
    const image = await CarImageModel.findOne({ uuid: imageUUID, carID });
    if (!car || !image) {
      return NextResponse.json({ msg: "NOT_FOUND" }, { status: 404 });
    }

    const oldPath = car.imagePath;
    const oldPublicID = car.imagePublicID;
    car.imagePath = image.path;
    car.imagePublicID = image.public_id;
    await car.save();

    if (oldPath) {
      image.path = oldPath;
      image.public_id = oldPublicID || "";
      await image.save();
    } else {
      await CarImageModel.deleteOne({ _id: image._id });
    }

    return NextResponse.json({ msg: "COVER_SET", imagePath: car.imagePath, image: oldPath ? image : null });
  } catch (error) {
    return fail("ERROR_SET_COVER", error);
  }
}

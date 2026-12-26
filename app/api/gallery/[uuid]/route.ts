import CarImageModel from "@/app/models/carimage";
import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/session";

// GET GALLERY IMAGES
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ uuid: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  console.log(params.uuid);

  try {
    // Primero por el orden que eligieron en el editor y, para las fotos viejas sin orden, por fecha como antes.
    const images = await CarImageModel.find({ carID: params.uuid }).sort({ order: 1, createdAt: -1 });
    return NextResponse.json(images);
  } catch (error) {
    return NextResponse.json({ msg: "ERROR_GET_GALLERY_IMAGES" }, { status: 400 });
  }
}



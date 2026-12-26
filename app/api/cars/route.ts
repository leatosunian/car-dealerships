import connectDB from "@/lib/db";
import CarModel from "@/app/models/car";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";
import { pickEditable } from "@/lib/vehicle/editable";

// GET ALL CARS
export async function GET(request: NextRequest, context: any) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const { search } = Object.fromEntries(new URL(request.url).searchParams);

  try {
    const searchQuery =
      search && search !== "null"
        ? { name: { $regex: new RegExp(search.toLowerCase(), "i") } }
        : {};

    const cars = await CarModel.find(searchQuery).sort({ createdAt: -1 }); 
    return NextResponse.json(cars);
  } catch (error) {
    return fail("ERROR_GET_CAR", error);
  }
}

// CREATE NEW CAR
export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  try {
    // El uuid lo genera el editor. Las fotos arrancan vacias y se suben despues, con el auto creado.
    const vehicle = await CarModel.create({ ...pickEditable(data), uuid: data.uuid, imagePath: "", imagePublicID: "" });
    return NextResponse.json(vehicle);
  } catch (error) {
    return fail("ERROR_CREATE_CAR", error);
  }
}

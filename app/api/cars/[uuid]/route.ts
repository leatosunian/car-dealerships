import connectDB from "@/lib/db";
import CarModel from "@/app/models/car";
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import CarImageModel from "@/app/models/carimage";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";
import { pickEditable } from "@/lib/vehicle/editable";

// GET CAR BY UUID
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ uuid: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  try {
    const car = await CarModel.findOne({ uuid: params.uuid });
    if (!car) return NextResponse.json({ msg: "CAR_NOT_FOUND" }, { status: 404 });
    return NextResponse.json(car);
  } catch (error) {
    return fail("ERROR_GET_CAR", error);
  }
}

// DELETE CAR BY UUID
export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ uuid: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();

  try {
    cloudinary.config({
      cloud_name: 'dn48eveti',
      api_key: '661585856545528',
      api_secret: process.env.CLOUDINARY_SECRET,
    });
    // get car data
    const carToDelete = await CarModel.findOne({ uuid: params.uuid });
    if (!carToDelete) return NextResponse.json({ msg: "CAR_NOT_FOUND" }, { status: 404 });
    // get gallery data
    const gallery = await CarImageModel.find({ carID: params.uuid });
    // delete car
    await CarModel.findOneAndDelete({ uuid: params.uuid });
    // delete thumbnail from cloudinary
    // Un auto sin portada tiene imagePublicID vacio y cloudinary tira error. El auto ya estaba borrado
    // a esta altura, pero la pantalla decia que no se habia podido eliminar.
    if (carToDelete.imagePublicID) await cloudinary.uploader.destroy(carToDelete.imagePublicID);
    // delete gallery images from cloudinary
    for (const image of gallery) {
      await cloudinary.uploader.destroy(image.public_id);
      await CarImageModel.deleteOne({ _id: image._id });
    }

    return NextResponse.json({ msg: "CAR_DELETED" });
  } catch (error) {
    return fail("ERROR_DELETE_CAR", error);
  }
}

// EDIT CAR
export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ uuid: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  const { uuid } = params;
  const data = await request.json();
  try {
    const car = await CarModel.findOneAndUpdate({ uuid }, pickEditable(data), {
      new: true,
    });
    if (!car) return NextResponse.json({ msg: "CAR_NOT_FOUND" }, { status: 404 });
    return NextResponse.json(car);
  } catch (error) {
    return fail("ERROR_EDIT_CAR", error);
  }
}

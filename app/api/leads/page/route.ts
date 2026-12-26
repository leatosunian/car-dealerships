import PageLeadModel from "@/app/models/pagelead";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// Guarda una consulta de la web. Es la unica ruta de la API que funciona sin estar logueado:
// la llaman el formulario de contacto y el cotizador, que los usa cualquier visitante.
// Por eso se toman solo estos campos, y no se devuelve lo que se guardo.
export async function POST(request: NextRequest) {
  await connectDB();
  const { name, surname, phone, vehicleInfo, vehicleYear, vehicleKm } = await request.json();

  try {
    await PageLeadModel.create({
      name,
      surname,
      phone,
      vehicleInfo,
      vehicleYear,
      vehicleKm,
      status: "PENDING",
      employeeAsignedID: "-",
    });
    return NextResponse.json({ msg: "QUESTION_CREATED" });
  } catch (error) {
    return fail("QUESTION_CREATION_ERROR", error);
  }
}

export async function GET(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();

  try {
    const questions = await PageLeadModel.find({ status: "PENDING" });
    return NextResponse.json({ msg: "QUESTIONS_GET", questions });
  } catch (error) {
    return fail("QUESTIONS_GET_ERROR", error);
  }
}

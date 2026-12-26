import CarModel, { ICar } from "@/app/models/car";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// GET ALL CARS
export async function GET(request: NextRequest, context: any) {
  const denied = await requireSession();
  if (denied) return denied;

  const { search } = Object.fromEntries(new URL(request.url).searchParams);
  try {
    await connectDB();
    const searchQuery =
      search && (search !== "null") !== null
        ? {
            name: { $regex: new RegExp(search.toLowerCase(), "i") }
          }
        : {};
    const cars = await CarModel.find(searchQuery).sort({ createdAt: -1 }).limit(10);
    return NextResponse.json(cars);
  } catch (error) {
    return fail("ERROR_GET_CAR", error);
  }
}
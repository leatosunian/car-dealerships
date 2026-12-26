import LeadModel from "@/app/models/lead";
import LeadVehiclesModel from "@/app/models/leadvehicles";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  // save lead vehicles data
  try {
    const newLeadVehicles = await LeadVehiclesModel.create(data);

    return NextResponse.json({
      msg: "LEAD_VEHICLES_CREATED",
      newLeadVehicles,
    });
  } catch (error) {
    return fail("LEAD_VEHICLES_CREATION_ERROR", error);
  }
}

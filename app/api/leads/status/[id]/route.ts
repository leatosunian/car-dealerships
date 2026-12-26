import connectDB from "@/lib/db";
import LeadModel, { ILead } from "@/app/models/lead";
import { NextRequest, NextResponse } from "next/server";
import LeadVehiclesModel from "@/app/models/leadvehicles";
import CarModel from "@/app/models/car";
import TaskModel from "@/app/models/task";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// EDIT CAR
export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  const { id } = params;
  const data = await request.json();
  try {
    const user = await LeadModel.findOneAndUpdate({ _id: id }, data, {
      new: true,
    });
    return NextResponse.json(user);
  } catch (error) {
    return fail("ERROR_EDIT_STATUS", error);
  }
}

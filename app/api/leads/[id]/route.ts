import connectDB from "@/lib/db";
import LeadModel, { ILead } from "@/app/models/lead";
import { NextRequest, NextResponse } from "next/server";
import LeadVehiclesModel from "@/app/models/leadvehicles";
import CarModel from "@/app/models/car";
import TaskModel from "@/app/models/task";
import AdminModel from "@/app/models/admin";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// GET LEAD BY UUID
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  try {
    //console.log('params', params.id);

    const lead = await LeadModel.findOne({ _id: params.id });
    if (!lead) return NextResponse.json({ msg: "LEAD_NOT_FOUND" }, { status: 404 });
    let intInVehicle: any = {};
    //console.log('lead', lead);

    const leadVehicles = await LeadVehiclesModel.findOne({ leadID: params.id });
    //console.log('leadVehicles', leadVehicles);
    if (leadVehicles !== null) {

      intInVehicle = await CarModel.findOne({
        uuid: leadVehicles.leadPrefVehicleUUID,
      });
      //console.log('intInVehicle', intInVehicle);
    }


    const seller = await AdminModel.findOne({ _id: lead.employeeID });
    //console.log('seller', seller);

    return NextResponse.json({
      msg: "LEAD_GET",
      lead,
      leadVehicles,
      intInVehicle,
      seller,
    });
  } catch (error) {
    return fail("ERROR_GET_LEAD", error);
  }
}

// DELETE LEAD BY UUID
export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();

  try {
    const leadDeleted = await LeadModel.findOneAndDelete({ _id: params.id });
    const leadVehiclesDeleted = await LeadVehiclesModel.findOneAndDelete({
      leadID: params.id,
    });
    const leadTasksDeleted = await TaskModel.findOneAndDelete({
      leadID: params.id,
    });
    console.log("leadDeleted", leadDeleted);
    console.log("leadVehiclesDeleted", leadVehiclesDeleted);
    console.log("leadTasksDeleted", leadTasksDeleted);

    return NextResponse.json({ msg: "LEAD_DELETED" });
  } catch (error) {
    return fail("ERROR_DELETE_LEAD", error);
  }
}

// EDIT LEAD
export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  const { id } = params;
  const data: ILead = await request.json();
  console.log('edit lead data', data);
  if (!data.interestedInName) {
    data.interestedIn = "No especificado."
    data.interestedInName = "No especificado."
  }
  try {
    const updatedLead = await LeadModel.findOneAndUpdate({ _id: id }, data, {
      new: true,
    });
    return NextResponse.json(updatedLead);
  } catch (error) {
    return fail("ERROR_EDIT_LEAD", error);
  }
}

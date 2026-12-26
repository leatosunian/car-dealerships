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
  const data = await request.formData();
  cloudinary.config({
    cloud_name: 'dn48eveti',
    api_key: '661585856545528',
    api_secret: process.env.CLOUDINARY_SECRET,
  });

  // Extrae los valores del FormData
  const leadName = data.get("leadName") as string;
  const leadYear = data.get("leadYear") as string;
  const leadKilometers = data.get("leadKilometers") as string;
  const leadMotor = data.get("leadMotor") as string;
  const leadType = data.get("leadType") as string;
  const leadCurrency = data.get("leadCurrency") as string;
  const leadPrice = data.get("leadPrice") as string;
  const interestedIn = data.get("interestedIn") as string;
  const interestedInName = data.get("interestedInName") as string;
  const leadVehicleName = data.get("leadVehicleName") as string;
  const leadID = data.get("leadID") as string;
  const leadPrefVehicleUUID = data.get("leadPrefVehicleUUID") as string;
  const leadObservations = data.get("leadObservations") as string;
  const leadVehicleImage = data.getAll("leadVehicleImage") as File[];


  let leadVehicleImagePath = "";

  // upload lead vehicle thumbnail in cloudinary
  if (
    Array.isArray(leadVehicleImage) &&
    leadVehicleImage.length > 0 &&
    leadVehicleImage[0] instanceof File &&
    leadVehicleImage[0].name !== "undefined"
  ) {
    const bytes = await leadVehicleImage[0].arrayBuffer();
    const buffer = Buffer.from(bytes);
    try {
      const cloudinaryResponse: any = await new Promise((resolve, reject) => {
        cloudinary.uploader
          .upload_stream({}, (error, result) => {
            if (error) {
              reject(error);
            }
            resolve(result);
          })
          .end(buffer);
      });

      leadVehicleImagePath = cloudinaryResponse.secure_url;
    } catch (error) {
      return fail("LEAD_VEHICLE_UPLOAD_THUMB_ERROR", error);
    }
  }

  // save lead vehicles data
  try {
    const newLeadVehicles = await LeadVehiclesModel.create({
      leadName,
      leadYear,
      leadKilometers,
      leadMotor,
      leadType,
      leadCurrency,
      leadPrice,
      leadID,
      leadPrefVehicleUUID,
      leadObservations,
      leadVehicleImage: leadVehicleImagePath,
    });

    const editLeadInterestedIn = await LeadModel.findByIdAndUpdate(
      { _id: leadID },
      { interestedIn, interestedInName, leadVehicleName },
      { new: true }
    );
    console.log('editLeadInterestedIn', editLeadInterestedIn);

    return NextResponse.json({
      msg: "LEAD_VEHICLES_CREATED",
      newLeadVehicles,
    });
  } catch (error) {
    return fail("LEAD_VEHICLES_CREATION_ERROR", error);
  }

}

export async function GET(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();

  try {
    const leads = await LeadVehiclesModel.find();
    return NextResponse.json({ msg: "LEAD_GET", leads });
  } catch (error) {
    return fail("GET_LEAD_ERROR", error);
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  delete data.interestedIn
  console.log('edit ', data);
  if (!data.leadPrefVehicleUUID) {
    data.leadPrefVehicleUUID = ""
  }
  try {
    const editedLead = await LeadVehiclesModel.findOneAndUpdate(
      { leadID: data.leadID },
      data,
      { new: true }
    );
    return NextResponse.json({ msg: "LEAD_EDITED", editedLead });
  } catch (error) {
    return fail("EDIT_LEAD_ERROR", error);
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  console.log(data);

  try {
    await LeadVehiclesModel.findByIdAndDelete(data);
    return NextResponse.json({ msg: "LEAD_DELETED" });
  } catch (error) {
    return fail("DELETE_LEAD_ERROR", error);
  }
}

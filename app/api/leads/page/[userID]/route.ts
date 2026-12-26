import PageLeadModel from "@/app/models/pagelead";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  console.log(data);

  data.status = "PENDING";
  data.employeeAsignedID = "";
  try {
    const newLead = await PageLeadModel.create(data);
    return NextResponse.json({ msg: "LEAD_CREATED", newLead });
  } catch (error) {
    return fail("LEAD_CREATION_ERROR", error);
  }
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ userID: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();

  try {
    const questions = await PageLeadModel.find({ status: "PENDING" });
    const asignedQuestions = await PageLeadModel.find({
      employeeAsignedID: params.userID,
    });
    return NextResponse.json({
      msg: "QUESTIONS_GET",
      questions,
      asignedQuestions,
    });
  } catch (error) {
    return fail("QUESTIONS_GET_ERROR", error);
  }
}

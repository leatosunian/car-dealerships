import PageLeadModel from "@/app/models/pagelead";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ questionID: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  const data = await request.json();
  console.log(data);

  try {
    const updatedQuestion = await PageLeadModel.findOneAndUpdate(
      { _id: params.questionID },
      data,
      { new: true }
    );
    return NextResponse.json({ msg: "QUESTION_UPDATED", updatedQuestion });
  } catch (error) {
    return fail("QUESTION_UPDATE_ERROR", error);
  }
}

export async function GET(
  request: NextRequest,
  props: { params: Promise<{ questionID: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();

  try {
    const questions = await PageLeadModel.find({ status: "PENDING" });
    const asignedQuestions = await PageLeadModel.find({
      employeeAsignedID: params.questionID,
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

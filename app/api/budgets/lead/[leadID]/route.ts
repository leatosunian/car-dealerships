import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import BudgetModel from "@/app/models/budget";
import BudgetBonifModel from "@/app/models/budgetbonif";
import connectDB from "@/lib/db";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// get budgets only by leadID
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ leadID: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  try {
    const budgets = await BudgetModel.find({ leadID: params.leadID });
    return NextResponse.json(budgets);
  } catch (error) {
    return fail("ERROR_GET_BUDGETS", error);
  }
}

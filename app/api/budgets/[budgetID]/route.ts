import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import BudgetModel from "@/app/models/budget";
import BudgetBonifModel from "@/app/models/budgetbonif";
import connectDB from "@/lib/db";
import LeadModel from "@/app/models/lead";
import TaskModel from "@/app/models/task";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

// get budget by ID
export async function GET(
  request: NextRequest,
  props: { params: Promise<{ budgetID: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  try {
    const budget = await BudgetModel.findOne({ _id: params.budgetID });
    const budgetBonifs = await BudgetBonifModel.find({budgetID: params.budgetID})
    
    return NextResponse.json({msg: 'BUDGET_GET', budget, budgetBonifs});
  } catch (error) {
    return fail("ERROR_GET_BUDGETS", error);
  }
}

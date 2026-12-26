import LeadModel from "@/app/models/lead";
import TaskModel from "@/app/models/task";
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
  
  try {
    const newTask = await TaskModel.create(data);
    return NextResponse.json({ msg: "TASK_CREATED", newTask });
  } catch (error) {
    return fail("TASK_CREATION_ERROR", error);
  }
}

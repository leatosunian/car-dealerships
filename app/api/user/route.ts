import connectDB from "@/lib/db";
import { NextResponse } from "next/server";
import AdminModel from "@/app/models/admin"
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  try {
    const user = await AdminModel.find();
    return NextResponse.json(user);
  } catch (error) {
    return fail("GET_USER_ERROR", error);
  }
}

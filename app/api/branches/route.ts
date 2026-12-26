import BranchModel from "@/app/models/branch";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = await requireSession("ADMIN");
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  try {
    const newBranch = await BranchModel.create(data);
    return NextResponse.json({ msg: "BRANCH_CREATED", newBranch });
  } catch (error) {
    return fail("BRANCH_CREATION_ERROR", error);
  }
}

export async function GET(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();

  try {
    const branches = await BranchModel.find();
    return NextResponse.json({ msg: "BRANCHES_GET", branches });
  } catch (error) {
    return fail("GET_BRANCH_ERROR", error);
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireSession("ADMIN");
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  console.log(data);

  try {
    const editedBranch = await BranchModel.findByIdAndUpdate(
      { _id: data._id },
      data,
      { new: true }
    );
    return NextResponse.json({ msg: "BRANCH_EDITED", editedBranch });
  } catch (error) {
    return fail("EDIT_BRANCH_ERROR", error);
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireSession("ADMIN");
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  console.log(data);

  try {
    await BranchModel.findByIdAndDelete(data);
    return NextResponse.json({ msg: "BRANCH_DELETED" });
  } catch (error) {
    return fail("DELETE_BRANCH_ERROR", error);
  }
}

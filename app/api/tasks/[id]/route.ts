import TaskModel from "@/app/models/task";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function GET(request: NextRequest,props: { params: Promise<{ id: string }> }) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
    
  try {
    const pendingTasks = await TaskModel.find({ $and: [
      {leadID: params.id},
      {status: 'Pendiente'}
    ]}).sort({createdAt: -1});
    const completedTasks = await TaskModel.find({ $and: [
      {leadID: params.id},
      {status: 'Completada'}
    ]}).sort({createdAt: -1});
    return NextResponse.json({ msg: "TASKS_GET", pendingTasks, completedTasks });
  } catch (error) {
    return fail("GET_TASKS_ERROR", error);
  }
}

export async function PUT(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  const data = await request.json();
  console.log(data);

  try {
    const editedLead = await TaskModel.findByIdAndUpdate(
      { _id: data._id },
      data,
      { new: true }
    );
    return NextResponse.json({ msg: "TASK_EDITED", editedLead });
  } catch (error) {
    return fail("EDIT_TASK_ERROR", error);
  }
}

export async function DELETE(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const denied = await requireSession();
  if (denied) return denied;

  const params = await props.params;
  await connectDB();
  const data = await request.json();
  console.log(data);

  try {
    await TaskModel.findByIdAndDelete(data);
    return NextResponse.json({ msg: "TASK_DELETED" });
  } catch (error) {
    return fail("DELETE_TASK_ERROR", error);
  }
}

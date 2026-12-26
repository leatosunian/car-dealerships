import LeadModel from "@/app/models/lead";
import TaskModel from "@/app/models/task";
import connectDB from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { fail } from "@/lib/api-error";
import { requireSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const data = await request.json();
  data.status = "Pendiente";
  try {
    // chequear que el lead no tenga tareas anteriores para cambiar status de lead a "En gestión"
    const existsTask = await TaskModel.find({ leadID: data.leadID });

    const newTask = await TaskModel.create(data);

    if (existsTask.length === 0) {
      const updatedLead = await LeadModel.findByIdAndUpdate(
        data.leadID,
        { status: "En gestión", pendingTask: data.title },
        {
          new: true,
        }
      );
      return NextResponse.json({ msg: "TASK_CREATED", newTask, updatedLead });
    } else {
      // consultar tareas pendientes:
      const pendingTasks = await TaskModel.find({
        $and: [{ leadID: data.leadID }, { status: "Pendiente" }],
      }).sort({ createdAt: 1 });
      console.log("pendingTasks", pendingTasks);

      // - si no hay, actualizar pendingTask en Lead a " - "
      if (pendingTasks.length === 0) {
        console.log("no hay tareas");

        await LeadModel.findByIdAndUpdate(data.leadID, {
          pendingTask: "-",
        });
      }
      // - si hay, actualizar pendingTask en Lead a la primer tarea pendiente
      if (pendingTasks.length > 0) {
        console.log("hay tareas");
        console.log(pendingTasks[0].title);
        await LeadModel.findByIdAndUpdate(data.leadID, {
          pendingTask: pendingTasks[0].title,
        });
      }
      return NextResponse.json({ msg: "TASK_CREATED", newTask });
    }
  } catch (error) {
    return fail("TASK_CREATION_ERROR", error);
  }
}

// Tareas pendientes de todos los leads, la mas proxima primero. La usa el Inicio del panel
// para armar la lista de tareas del dia. Cada tarea viene con el nombre del lead y el vehiculo
// que le interesa, asi la pantalla no tiene que hacer un pedido por cada lead.
// limit: cuantas traer, por defecto 40. Por ejemplo /api/tasks?limit=10 da las 10 mas cercanas.
export async function GET(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

  await connectDB();
  const limit = Math.min(parseInt(new URL(request.url).searchParams.get("limit") || "40"), 200);
  try {
    const tasks = await TaskModel.find({ status: "Pendiente" }).sort({ dateToDo: 1 }).limit(limit).lean();
    // leadID se guarda como string. Si alguno quedo mal cargado y no es un ObjectId valido,
    // el $in de abajo tiraria error de cast y se caeria toda la lista, por eso se filtran antes.
    const ids = [...new Set(tasks.map((t: any) => t.leadID))].filter((id) => isValidObjectId(id));
    const leads = await LeadModel.find({ _id: { $in: ids } }, { name: 1, surname: 1, interestedInName: 1 }).lean();
    const byId = new Map(leads.map((l: any) => [String(l._id), l]));
    // Cuando se borra un lead sus tareas quedan en la base. Esas se dejan afuera: no tienen
    // a quien llamar y el link a la ficha daria una pagina vacia.
    const withLead = tasks
      .filter((t: any) => byId.has(String(t.leadID)))
      .map((t: any) => {
        const l: any = byId.get(String(t.leadID));
        return {
          ...t,
          leadName: `${l.name} ${l.surname}`,
          leadVehicle: l.interestedInName || "",
        };
      });
    return NextResponse.json({ msg: "TASKS_GET", tasks: withLead });
  } catch (error) {
    console.error("GET_TASKS_ERROR", error);
    return NextResponse.json({ msg: "GET_TASKS_ERROR", tasks: [] }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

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

export async function DELETE(request: NextRequest) {
  const denied = await requireSession();
  if (denied) return denied;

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

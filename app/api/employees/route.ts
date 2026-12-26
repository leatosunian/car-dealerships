import AdminModel from "@/app/models/admin";
import { NextRequest, NextResponse } from "next/server";
import { fail } from "@/lib/api-error";
import { hashPassword } from "@/lib/password";
import { requireSession } from "@/lib/session";

// Datos que se pueden cambiar desde la pantalla de empleados. Se copian uno por uno para que no
// se pueda escribir cualquier cosa en la base agregando campos al pedido.
const EDITABLE = ["name", "surname", "phone", "email", "role"] as const;

// Arma lo que se guarda a partir de lo que mando el formulario. La contraseña se cifra aca, asi
// ni el alta ni la edicion la pueden guardar tal cual.
// En la edicion la contraseña suele venir vacia, que quiere decir "dejala como esta".
async function toEmployee(data: any) {
  const employee: Record<string, unknown> = {};
  for (const key of EDITABLE) if (data[key] !== undefined) employee[key] = data[key];
  if (data.password) employee.password = await hashPassword(String(data.password));
  return employee;
}

export async function POST(request: NextRequest) {
  const denied = await requireSession("ADMIN");
  if (denied) return denied;

  const data = await request.json();
  try {
    const employee = await toEmployee(data);
    const created = await AdminModel.create({ ...employee, username: data.username, uuid: data.uuid });
    // create devuelve el documento completo, con el hash incluido. Se lo saca de la respuesta.
    const { password, ...newUser } = created.toObject();
    return NextResponse.json({ msg: "USER_CREATED", newUser });
  } catch (error) {
    return fail("USER_CREATION_ERROR", error);
  }
}

// La lista la puede pedir cualquiera que este logueado: los formularios de leads y de
// cotizaciones la usan para elegir a que empleado se le asigna.
export async function GET() {
  const denied = await requireSession();
  if (denied) return denied;

  try {
    const employees = await AdminModel.find();
    return NextResponse.json({ msg: "USER_GET", employees });
  } catch (error) {
    return fail("GET_USER_ERROR", error);
  }
}

export async function PUT(request: NextRequest) {
  const denied = await requireSession("ADMIN");
  if (denied) return denied;

  const data = await request.json();
  try {
    // runValidators hace que Mongoose revise el rol tambien al editar. Sin eso solo lo mira al crear.
    const editedUser = await AdminModel.findByIdAndUpdate(data._id, await toEmployee(data), {
      new: true,
      runValidators: true,
    });
    if (!editedUser) return NextResponse.json({ msg: "USER_NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ msg: "USER_EDITED", editedUser });
  } catch (error) {
    return fail("EDIT_USER_ERROR", error);
  }
}

export async function DELETE(request: NextRequest) {
  const denied = await requireSession("ADMIN");
  if (denied) return denied;

  const id = await request.json();
  try {
    await AdminModel.findByIdAndDelete(id);
    return NextResponse.json({ msg: "USER_DELETED" });
  } catch (error) {
    return fail("DELETE_USER_ERROR", error);
  }
}

import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import AdminModel from "@/app/models/admin";
import { authOptions, type IAdminSession } from "@/lib/auth";
import connectDB from "@/lib/db";

// Revisa que quien llama a la API este logueado en el admin. Va en la primera linea de cada ruta
// privada, porque proxy.ts protege las pantallas de /admin/dashboard pero no las rutas de /api.
// Si puede pasar devuelve null. Si no, devuelve la respuesta de error ya armada y la ruta solo
// la retorna: 401 si no hay sesion y 403 si hay pero el rol no alcanza.
// role: con "ADMIN" un empleado comun queda afuera. Lo usan empleados y sucursales, que en el
// menu tambien aparecen solo para administradores.
export async function requireSession(role?: "ADMIN") {
  const session = await getServerSession(authOptions);
  const sessionUser = session?.user as IAdminSession | undefined;
  if (!sessionUser?._id) return unauthorized();

  // La sesion dura 30 dias y vive en la cookie, no en la base. Por eso se busca al usuario en cada
  // pedido: si lo borraron o le cambiaron el rol, se nota en el momento y no cuando vence la cookie.
  await connectDB();
  const user = await AdminModel.findById(sessionUser._id).select("role").lean<{ role?: string }>();
  if (!user) return unauthorized();
  if (role && user.role !== role) return NextResponse.json({ msg: "FORBIDDEN" }, { status: 403 });
  return null;
}

function unauthorized() {
  return NextResponse.json({ msg: "UNAUTHORIZED" }, { status: 401 });
}

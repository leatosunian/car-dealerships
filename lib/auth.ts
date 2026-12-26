import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import connectDB from "@/lib/db";
import AdminModel from "@/app/models/admin";
import { verifyPassword } from "@/lib/password";

// Configuracion del login del admin. Esta separada de la ruta de next-auth porque tambien la
// necesita lib/session.ts para leer la sesion desde las demas rutas de la API.

export interface IAdminSession {
  id: string;
  _id: string;
  name: string;
  surname: string;
  username: string;
  uuid: string;
  role: "ADMIN" | "EMPLOYEE";
  phone: string;
  email: string;
}

// Elige uno por uno los datos del usuario que viajan al navegador. Antes iba el documento entero
// de la base, con la contraseña adentro, y cualquiera la podia ver en /api/auth/session.
// phone y email van porque el presupuesto los imprime como datos del vendedor, y _id lo usa la
// pantalla de cotizaciones para traer las que tiene asignadas cada empleado.
function toSessionUser(u: any): IAdminSession {
  return {
    id: String(u._id),
    _id: String(u._id),
    name: u.name,
    surname: u.surname,
    username: u.username,
    uuid: u.uuid,
    role: u.role,
    phone: u.phone,
    email: u.email,
  };
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      // Devolver null hace que next-auth rechace el ingreso. No se distingue si fallo el usuario
      // o la contraseña, para no confirmarle a un extraño que un usuario existe.
      async authorize(credentials) {
        const username = credentials?.username;
        const password = credentials?.password;
        // Tienen que ser texto. Si mandaran un objeto, por ejemplo { $ne: null } como usuario,
        // Mongo lo tomaria como una condicion y devolveria al primero que encuentre.
        if (typeof username !== "string" || typeof password !== "string") return null;
        try {
          await connectDB();
          const user = await AdminModel.findOne({ username }).select("+password");
          if (!user || !(await verifyPassword(password, user.password))) return null;
          return toSessionUser(user);
        } catch (error) {
          console.error("LOGIN_ERROR", error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    // user solo viene en el momento del login. En los demas pedidos se vuelve a filtrar lo que
    // ya estaba en el token, asi las sesiones abiertas antes de este cambio tambien pierden
    // la contraseña que traian.
    jwt({ token, user }) {
      const current = user || token.user;
      if (current) token.user = toSessionUser(current);
      return token;
    },
    session({ session, token }) {
      if (token.user) session.user = toSessionUser(token.user);
      return session;
    },
  },
  pages: {
    signIn: "/admin/login",
  },
};

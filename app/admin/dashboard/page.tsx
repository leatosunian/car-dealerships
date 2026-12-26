import { Metadata } from "next";
import DashboardHome from "@/components/admin/dashboard/home/DashboardHome";

export const metadata: Metadata = {
  title: "Inicio",
};

// Inicio del panel. Antes esta ruta estaba vacia y el login mandaba directo a Vehiculos.
export default function Dashboard() {
  return <DashboardHome />;
}

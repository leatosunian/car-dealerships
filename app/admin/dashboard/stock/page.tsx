import CarList from "@/components/admin/dashboard/stock/CarList";
import Link from "next/link";
import React from "react";
import { Metadata } from "next";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/admin/grafito/ui";
import CarModel from "@/app/models/car";
import connectDB from "@/lib/db";

export const metadata: Metadata = {
  title: "Vehículos",
};

// Sin esto Next arma la pagina una sola vez, al compilar, y el stock quedaria congelado.
export const dynamic = "force-dynamic";

// La lista se trae en el servidor. Mientras tanto Next muestra stock/loading.tsx,
// que es una tabla fantasma con la misma forma que esta.
// Se lee directo de Mongo y no con un fetch a /api/cars: ese pedido sale del servidor sin la
// cookie de la persona, asi que la API lo rechazaria por no tener sesion.
async function getCars() {
  try {
    await connectDB();
    const cars = await CarModel.find().sort({ createdAt: -1 }).lean();
    // CarList corre en el navegador y Next no le deja pasar ObjectId ni Date. Con esta vuelta
    // quedan como texto, igual que cuando llegaban por la API.
    return JSON.parse(JSON.stringify(cars));
  } catch (error) {
    console.error("ERROR_GET_STOCK", error);
    return [];
  }
}

const StockList = async () => {
  const cars = await getCars();
  return (
    <>
      <PageHeader
        eyebrow="Inventario"
        title="Vehículos"
        count={cars.length}
        actions={
          <Link href="/admin/dashboard/stock/add" className="gf-btn dark">
            <Plus size={16} aria-hidden="true" />
            Cargar vehículo
          </Link>
        }
      />
      <CarList cars={cars} />
    </>
  );
};

export default StockList;

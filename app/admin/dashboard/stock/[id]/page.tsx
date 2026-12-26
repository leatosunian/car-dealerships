import React from "react";
import { Metadata } from "next";
import VehicleEditor from "@/components/admin/dashboard/vehicle/VehicleEditor";

export const metadata: Metadata = {
  title: "Editar vehículo",
};

// Edicion de vehiculo sobre la ficha. El id de la ruta es el uuid del auto.
const EditProduct = async (props: { params: Promise<{ id: string }> }) => {
  const params = await props.params;
  return <VehicleEditor uuid={params.id} />;
};

export default EditProduct;

import React from "react";
import { Metadata } from "next";
import VehicleEditor from "@/components/admin/dashboard/vehicle/VehicleEditor";

export const metadata: Metadata = {
  title: "Crear vehículo",
};

// Alta de vehiculo. Es el mismo editor sobre la ficha que la edicion, pero sin uuid:
// arranca vacio y crea el auto recien en el primer Guardar.
const AddProduct = () => {
  return <VehicleEditor />;
};

export default AddProduct;

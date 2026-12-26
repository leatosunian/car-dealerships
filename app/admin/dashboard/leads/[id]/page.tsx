import React from "react";
import LeadInfoForm from "@/components/admin/dashboard/leads/LeadDetails";
import { Metadata } from "next";
import { PageHeader } from "@/components/admin/grafito/ui";

export const metadata: Metadata = {
  title: "Ficha del lead",
};

// La ficha en si (datos, tareas, vehiculos y presupuestos) sigue siendo LeadDetails.
// Aca solo va el encabezado con la ruta para volver a Leads.
const LeadPage = () => {
  return (
    <>
      <PageHeader crumbs={[{ label: "Leads", href: "/admin/dashboard/leads" }, { label: "Ficha" }]} title="Ficha del lead" />
      <div className="gf-card">
        <LeadInfoForm />
      </div>
    </>
  );
};

export default LeadPage;

import React from "react";
import LeadEditForm from "@/components/admin/dashboard/leads/LeadEditInfo";
import { Metadata } from "next";
import { PageHeader } from "@/components/admin/grafito/ui";

export const metadata: Metadata = {
  title: "Editar lead",
};

const EditLeadPage = () => {
  return (
    <>
      <PageHeader crumbs={[{ label: "Leads", href: "/admin/dashboard/leads" }, { label: "Editar" }]} title="Editar lead" />
      <LeadEditForm />
    </>
  );
};

export default EditLeadPage;

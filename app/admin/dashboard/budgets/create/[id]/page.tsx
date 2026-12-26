import React from "react";
import CreateBudgetForm from "@/components/admin/dashboard/budgets/CreateBudgetForm";
import { Metadata } from "next";
import { PageHeader } from "@/components/admin/grafito/ui";

export const metadata: Metadata = {
  title: "Nuevo presupuesto",
};

const CreateBudgetPage = () => {
  return (
    <>
      <PageHeader crumbs={[{ label: "Leads", href: "/admin/dashboard/leads" }, { label: "Presupuesto" }]} title="Nuevo presupuesto" />
      <CreateBudgetForm />
    </>
  );
};

export default CreateBudgetPage;

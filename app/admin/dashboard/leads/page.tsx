import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { Plus } from "lucide-react";
import LeadsChart from "@/components/admin/dashboard/leads/LeadsChart";
import { PageHeader } from "@/components/admin/grafito/ui";

export const metadata: Metadata = {
  title: "Leads",
};

const LeadsPage = () => {
  return (
    <>
      <PageHeader
        eyebrow="Operación"
        title="Leads"
        actions={
          <Link href="/admin/dashboard/leads/create" className="gf-btn dark">
            <Plus size={16} aria-hidden="true" />
            Nuevo lead
          </Link>
        }
      />
      <LeadsChart />
    </>
  );
};

export default LeadsPage;

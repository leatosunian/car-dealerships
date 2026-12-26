import React from "react";
import QuestionsChart from "@/components/admin/dashboard/questions/QuestionsChart";
import { Metadata } from "next";
import { PageHeader } from "@/components/admin/grafito/ui";

export const metadata: Metadata = {
  title: "Cotizaciones web",
};

const QuestionsPage = () => {
  return (
    <>
      <PageHeader eyebrow="Llegan desde el formulario Cotizá tu usado del sitio" title="Cotizaciones web" />
      <div className="gf-card">
        <QuestionsChart />
      </div>
    </>
  );
};

export default QuestionsPage;

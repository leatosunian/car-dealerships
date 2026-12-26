"use client";

import { PageHeader } from "@/components/admin/grafito/ui";
import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import NewLeadForm from "@/components/admin/dashboard/leads/NewLeadForm";
import NewLeadVehiclesForm from "@/components/admin/dashboard/leads/NewLeadVehiclesForm";
import NewLeadEnd from "@/components/admin/dashboard/leads/NewLeadEnd";
import { ILead } from "@/app/models/lead";

const CreateLeadPage = () => {
  const [componentToShow, setComponentToShow] = useState<number>(1);
  const [createdLeadData, setCreatedLeadData] = useState<ILead>();
  
  return (
    <>
      <PageHeader crumbs={[{ label: "Leads", href: "/admin/dashboard/leads" }, { label: "Nuevo" }]} title="Nuevo lead" />
      <div className="gf-card">
        {componentToShow !== 3 && (
          <>
            <div className="justify-center w-4/5 mx-0 mt-10 mb-6 md:mx-auto md:my-12 h-fit">
              <ul className="relative flex flex-col gap-2 md:flex-row">
                <li className="flex flex-1 md:shrink md:basis-0 group gap-x-2 md:block">
                  <div className="flex flex-col items-center text-xs align-middle min-w-7 min-h-7 md:w-full md:inline-flex md:flex-wrap md:flex-row">
                    <span
                      className={`dark:bg-white dark:text-black text-white bg-black size-7 flex justify-center items-center shrink-0 font-medium rounded-full `}
                    >
                      1
                    </span>
                    <div className="w-px h-full mt-2 bg-gray-200 md:mt-0 md:ms-2 md:w-full md:h-px md:flex-1 group-last:hidden dark:bg-neutral-700"></div>
                  </div>

                  <div className="pb-5 grow md:grow-0 md:mt-3">
                    <span className="block text-sm font-medium text-gray-800 dark:text-white">
                      Datos personales
                    </span>
                    <p className="text-sm text-gray-500 dark:text-neutral-500">
                      Ingresá los datos del nuevo lead
                    </p>
                  </div>
                </li>

                <li className="flex gap-x-2 md:block">
                  <div className="flex flex-col items-center text-xs align-middle min-w-7 min-h-7 md:w-full md:inline-flex md:flex-wrap md:flex-row">
                    <span
                      className={`${
                        componentToShow === 2
                          ? "dark:bg-white dark:text-black text-white bg-black"
                          : "dark:bg-neutral-800 dark:text-white bg-gray-100"
                      } size-7 flex justify-center items-center shrink-0 font-medium text-gray-800 rounded-full `}
                    >
                      2
                    </span>
                    {/* <div className="w-px h-full mt-2 bg-gray-200 md:mt-0 md:ms-2 md:w-full md:h-px md:flex-1 group-last:hidden dark:bg-neutral-700"></div> */}
                  </div>
                  <div className="pb-5 grow md:grow-0 md:mt-3">
                    <span className="block text-sm font-medium text-gray-800 dark:text-white">
                      Cargar vehículos
                    </span>
                    <p className="text-sm text-gray-500 dark:text-neutral-500">
                      Ingresá el vehículo de interés y el usado del lead
                    </p>
                  </div>
                </li>

                {/* <li className="hidden md:block shrink w-fit">
                  <div className="inline-flex items-center w-full text-xs align-middle min-w-7 min-h-7">
                    <span
                      className={`${
                        componentToShow === 2
                          ? "dark:bg-white dark:text-black text-white bg-black"
                          : "dark:bg-neutral-800 dark:text-white bg-gray-100"
                      } size-7 flex justify-center items-center shrink-0 font-medium text-gray-800 rounded-full `}
                    >
                      3
                    </span>
                  </div>
                </li> */}
              </ul>
            </div>
          </>
        )}

        {/* Cambio de paso animado: el paso nuevo entra desde la derecha y el anterior sale
            por la izquierda. mode="wait" espera que termine de salir antes de mostrar el
            siguiente, si no los dos formularios quedarian apilados medio segundo. */}
        <div className="grid gap-0" style={{ overflow: "hidden" }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={componentToShow}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.28, ease: [0.2, 0.7, 0.2, 1] }}
            >
              {componentToShow === 1 && (
                <NewLeadForm
                  onChangeFormLastStep={() => setComponentToShow(3)}
                  onChangeFormStep={() => setComponentToShow(2)}
                  onSaveNewLeadData={(data) => setCreatedLeadData(data)}
                />
              )}
              {componentToShow === 2 && (
                <NewLeadVehiclesForm createdLeadData={createdLeadData} onChangeFormStep={() => setComponentToShow(3)} />
              )}
              {componentToShow === 3 && <NewLeadEnd createdLeadData={createdLeadData} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </>
  );
};

export default CreateLeadPage;

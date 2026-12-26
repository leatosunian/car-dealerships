"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import "dayjs/locale/es";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { AlertTriangle, Plus } from "lucide-react";
import { ICar } from "@/app/models/car";
import { ILead } from "@/app/models/lead";
import { IPageLead } from "@/app/models/pagelead";
import { LEAD_STAGES, PageHeader, Skeleton, leadStage, listItem, listParent } from "@/components/admin/grafito/ui";

type Task = {
  _id: string;
  title: string;
  dateToDo: string;
  leadID: string;
  leadName: string;
  leadVehicle: string;
};

// Pide una URL y devuelve el json, o null si falla. Cada tarjeta del inicio maneja su propio
// null mostrando un aviso, asi si se cae una API las demas tarjetas siguen andando.
async function getJson(url: string) {
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } catch {
    return null;
  }
}

// Saludo segun la hora del navegador. Antes de las 13 es "Buen día", hasta las 20 "Buenas tardes"
// y despues "Buenas noches".
function greeting() {
  const h = new Date().getHours();
  if (h < 13) return "Buen día";
  if (h < 20) return "Buenas tardes";
  return "Buenas noches";
}

// Etiqueta corta de cuando hay que hacer la tarea, con el estilo de la pastilla.
// Por ejemplo una tarea de ayer da "Vencida" en rojo, una de hoy a las 11:30 da "Hoy 11:30"
// y una del jueves que viene da "jue 20/11".
function whenLabel(date: string) {
  const d = dayjs(date);
  const today = dayjs().startOf("day");
  if (d.isBefore(today)) return { text: d.isSame(today.subtract(1, "day"), "day") ? "Ayer" : "Vencida", late: true };
  if (d.isSame(today, "day")) {
    // Si la hora quedo en 00:00 es porque se cargo sin hora, no tiene sentido mostrarla.
    const hm = d.format("HH:mm");
    return { text: hm === "00:00" ? "Hoy" : `Hoy ${hm}`, late: false };
  }
  return { text: d.locale("es").format("ddd DD/MM"), late: false };
}

// Segunda linea de una consulta de la web, por ejemplo "Ramiro L. · 2018 · 76.000 km".
// Las que llegan del formulario de contacto no son sobre un auto y traen un guion en el año y en los
// kilometros. En esas queda solo el nombre, porque convertir el guion a numero mostraba "NaN km".
function questionLine(q: IPageLead) {
  const initial = q.surname && q.surname !== "-" ? ` ${q.surname.charAt(0)}.` : "";
  const km = Number(q.vehicleKm);
  return [
    `${q.name}${initial}`,
    q.vehicleYear !== "-" ? q.vehicleYear : "",
    q.vehicleKm && !Number.isNaN(km) ? `${km.toLocaleString("es-AR")} km` : "",
  ].filter(Boolean).join(" · ");
}

export default function DashboardHome() {
  const { data: session }: any = useSession();
  // undefined es "todavia cargando" y null es "fallo". Se separan para que la tarjeta sepa
  // si mostrar el skeleton o el aviso de error.
  const [tasks, setTasks] = useState<Task[] | null | undefined>(undefined);
  const [leads, setLeads] = useState<ILead[] | null | undefined>(undefined);
  const [questions, setQuestions] = useState<IPageLead[] | null | undefined>(undefined);
  const [cars, setCars] = useState<ICar[] | null | undefined>(undefined);

  useEffect(() => {
    // Los cuatro pedidos salen a la vez y cada uno destraba su tarjeta apenas llega.
    getJson("/api/tasks?limit=12").then((d) => setTasks(d ? d.tasks : null));
    getJson("/api/leads?limit=500").then((d) => setLeads(d ? d.leads : null));
    getJson("/api/leads/page").then((d) => setQuestions(d ? d.questions : null));
    getJson("/api/cars").then((d) => setCars(Array.isArray(d) ? d : null));
  }, []);

  const funnel = useMemo(() => {
    if (!leads) return null;
    const by: Record<string, number> = {};
    leads.forEach((l) => {
      const k = leadStage(l.status);
      by[k] = (by[k] || 0) + 1;
    });
    // Ventas y perdidos del mes: se mira updatedAt porque el cambio de estado actualiza esa fecha.
    const month = dayjs().startOf("month");
    const soldMonth = leads.filter((l) => leadStage(l.status) === "Vendido" && dayjs(l.updatedAt).isAfter(month)).length;
    const lostMonth = leads.filter((l) => leadStage(l.status) === "Perdido" && dayjs(l.updatedAt).isAfter(month)).length;
    const open = (by.Pendiente || 0) + (by.Gestionando || 0) + (by.Negociando || 0);
    return { by, open, soldMonth, lostMonth };
  }, [leads]);

  const stock = useMemo(() => {
    if (!cars) return null;
    const active = cars.filter((c) => c.status !== "SOLD");
    return {
      published: active.filter((c) => c.show).length,
      reserved: active.filter((c) => c.status === "RESERVED").length,
      hidden: active.filter((c) => !c.show).length,
      noPhoto: active.filter((c) => !c.imagePath).length,
    };
  }, [cars]);

  const name = session?.user?.name;
  const today = dayjs().locale("es").format("dddd D [de] MMMM");

  return (
    <>
      <PageHeader
        eyebrow={today.charAt(0).toUpperCase() + today.slice(1)}
        title={`${greeting()}${name ? `, ${name}` : ""}.`}
        actions={
          <Link href="/admin/dashboard/leads/create" className="gf-btn dark">
            <Plus size={16} aria-hidden="true" />
            Nuevo lead
          </Link>
        }
      />

      <motion.div
        variants={listParent}
        initial="hidden"
        animate="show"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20, alignItems: "start" }}
      >
        <motion.section variants={listItem} className="gf-card" style={{ gridRow: "span 2" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <h2>Tareas pendientes</h2>
            {tasks && <span className="num mut" style={{ fontSize: 14 }}>{tasks.length}</span>}
          </div>
          {tasks === undefined && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 18 }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                    <Skeleton w="70%" h={15} />
                    <Skeleton w="45%" h={11} />
                  </div>
                  <Skeleton w={64} h={24} r={999} />
                </div>
              ))}
            </div>
          )}
          {tasks === null && <p className="mut" style={{ fontSize: 14 }}>No se pudieron cargar las tareas.</p>}
          {tasks && tasks.length === 0 && (
            <p className="mut" style={{ fontSize: 14, marginTop: 16 }}>No hay tareas pendientes. Todo al día.</p>
          )}
          {tasks && tasks.length > 0 && (
            <motion.ul variants={listParent} initial="hidden" animate="show" style={{ listStyle: "none", margin: "8px 0 0", padding: 0 }}>
              {tasks.map((t) => {
                const w = whenLabel(t.dateToDo);
                return (
                  <motion.li key={t._id} variants={listItem}>
                    <Link
                      href={`/admin/dashboard/leads/${t.leadID}`}
                      style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 0", borderTop: "1px solid var(--line)", textDecoration: "none", color: "var(--ink)" }}
                    >
                      <div style={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0, flex: 1 }}>
                        <span style={{ fontSize: 15, fontWeight: 500 }}>{t.title}</span>
                        <span className="mut" style={{ fontSize: 13 }}>
                          {t.leadName}
                          {t.leadVehicle && t.leadVehicle !== "No especificado." ? ` · ${t.leadVehicle}` : ""}
                        </span>
                      </div>
                      <span
                        className="gf-pill num"
                        style={w.late ? { background: "var(--bad-bg)", color: "var(--bad)" } : { background: "var(--mist)", color: "#3a3a38" }}
                      >
                        {w.text}
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </motion.ul>
          )}
        </motion.section>

        <motion.section variants={listItem} className="gf-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <h2>Embudo de leads</h2>
            {funnel && <span className="mut" style={{ fontSize: 13 }}>{funnel.open} abiertos</span>}
          </div>
          {funnel === null && leads === undefined && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
              <Skeleton h={44} r={10} />
              <div style={{ display: "flex", gap: 12 }}>
                <Skeleton h={40} />
                <Skeleton h={40} />
                <Skeleton h={40} />
              </div>
            </div>
          )}
          {leads === null && <p className="mut" style={{ fontSize: 14 }}>No se pudieron cargar los leads.</p>}
          {funnel && (
            <>
              <div style={{ display: "flex", height: 44, gap: 4, margin: "20px 0 16px" }}>
                {LEAD_STAGES.slice(0, 3).map((s, i) => (
                  // Cada tramo de la barra crece desde 0 hasta su proporcion. flex usa el conteo
                  // directo: 8, 7 y 6 leads dan tres tramos de casi el mismo ancho. El max con 0.2
                  // es para que una etapa vacia igual se vea como una rayita y no desaparezca.
                  <motion.div
                    key={s.key}
                    initial={{ flexGrow: 0 }}
                    animate={{ flexGrow: Math.max(funnel.by[s.key] || 0, 0.2) }}
                    transition={{ duration: 0.7, delay: 0.15 + i * 0.08, ease: [0.2, 0.7, 0.2, 1] }}
                    style={{
                      flexBasis: 0,
                      background: i === 0 ? "#d9c39a" : i === 1 ? "#9fb6d6" : "#161616",
                      borderRadius: i === 0 ? "10px 4px 4px 10px" : i === 2 ? "4px 10px 10px 4px" : 4,
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 12 }}>
                {LEAD_STAGES.slice(0, 3).map((s) => (
                  <Link key={s.key} href="/admin/dashboard/leads" style={{ textDecoration: "none", color: "var(--ink)" }}>
                    <div className="num" style={{ fontSize: 28, fontWeight: 600 }}>{funnel.by[s.key] || 0}</div>
                    <div className="mut" style={{ fontSize: 13 }}>{s.label}</div>
                  </Link>
                ))}
              </div>
              <p style={{ margin: "18px 0 0", paddingTop: 14, borderTop: "1px solid var(--line)", fontSize: 14, color: "#3a3a38" }}>
                Este mes: <strong className="num">{funnel.soldMonth} vendidos</strong>, {funnel.lostMonth} perdidos.
              </p>
            </>
          )}
        </motion.section>

        <motion.section variants={listItem} className="gf-card dark">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
            <h2>Cotizaciones del sitio</h2>
            {questions && questions.length > 0 && (
              <span className="gf-pill" style={{ background: "var(--ink-4)", color: "#7fcb8f" }}>
                {questions.length} sin asignar
              </span>
            )}
          </div>
          <p style={{ margin: "6px 0 4px", fontSize: 13, color: "var(--fog)" }}>Gente que quiere vender o entregar su auto.</p>
          {questions === undefined && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 14, opacity: 0.25 }}>
              <Skeleton w="70%" />
              <Skeleton w="55%" />
              <Skeleton w="65%" />
            </div>
          )}
          {questions === null && <p style={{ fontSize: 14, color: "var(--fog)" }}>No se pudieron cargar.</p>}
          {questions && questions.length === 0 && <p style={{ fontSize: 14, color: "var(--fog)", marginTop: 14 }}>No hay cotizaciones nuevas.</p>}
          {questions &&
            questions.slice(0, 3).map((q) => (
              <div key={String(q._id)} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid var(--ink-4)" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 500 }}>{q.vehicleInfo}</div>
                  <div className="num" style={{ fontSize: 13, color: "var(--fog)" }}>
                    {questionLine(q)}
                  </div>
                </div>
              </div>
            ))}
          {questions && questions.length > 0 && (
            <Link
              href="/admin/dashboard/questions"
              className="gf-btn sm"
              style={{ marginTop: 12, background: "transparent", color: "var(--mist)", borderColor: "var(--ink-5)" }}
            >
              Ver y asignar
            </Link>
          )}
        </motion.section>
      </motion.div>

      <motion.section
        className="gf-card"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
        style={{ marginTop: 20, display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "space-between" }}
      >
        <div style={{ display: "flex", gap: 40, flexWrap: "wrap" }}>
          {[
            { n: stock?.published, l: "Publicados en la web" },
            { n: stock?.reserved, l: "Reservados" },
            { n: stock?.hidden, l: "Ocultos" },
          ].map((s) => (
            <div key={s.l}>
              {stock ? <div className="num" style={{ fontSize: 32, fontWeight: 600 }}>{s.n}</div> : <Skeleton w={48} h={36} style={{ marginBottom: 4 }} />}
              <div className="mut" style={{ fontSize: 13 }}>{s.l}</div>
            </div>
          ))}
        </div>
        {stock && stock.noPhoto > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 18px", borderRadius: 16, background: "#fff", border: "1px solid var(--line)", flexWrap: "wrap" }}>
            <AlertTriangle size={20} color="var(--warn)" aria-hidden="true" />
            <span style={{ fontSize: 14 }}>
              <strong>
                {stock.noPhoto} {stock.noPhoto === 1 ? "vehículo sin foto" : "vehículos sin fotos"}
              </strong>{" "}
              no se ven bien en el sitio.
            </span>
            <Link href="/admin/dashboard/stock" style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)" }}>
              Revisar
            </Link>
          </div>
        )}
      </motion.section>
    </>
  );
}

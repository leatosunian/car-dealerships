"use client";

import { readJson } from "@/lib/read-json";
import React, { useState } from "react";
import { Copy, Search, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { EQUIPMENT, EQUIPMENT_GROUPS, cleanEquipment, findEquipment, groupEquipment, matchesSearch, normalize } from "@/lib/vehicle/equipment";
import { VehicleData } from "./fields";

type Props = {
  data: VehicleData;
  preview: boolean;
  changed: boolean;
  onChange: (key: string, value: any) => void;
};

// Panel de equipamiento del editor de vehiculos. Cada item es un boton que se marca con un toque,
// y lo que no esta en el catalogo se agrega como extra desde el mismo buscador.
// No guarda nada por su cuenta: avisa con onChange y todo sale junto con el boton Guardar.
export default function EquipmentPanel({ data, preview, changed, onChange }: Props) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  // Autos de los que se puede copiar. En null la lista esta cerrada.
  const [sources, setSources] = useState<VehicleData[] | null>(null);
  const [loading, setLoading] = useState(false);

  const marked: string[] = data.equipment || [];
  const extras: string[] = data.extras || [];
  const total = marked.length + extras.length;
  const text = query.trim();
  const found = EQUIPMENT.filter((e) => matchesSearch(e, text));

  function toggle(id: string) {
    onChange("equipment", cleanEquipment(marked.includes(id) ? marked.filter((m) => m !== id) : [...marked, id]));
  }

  function addExtra(value: string) {
    if (!extras.some((e) => normalize(e) === normalize(value))) onChange("extras", [...extras, value]);
    setQuery("");
  }

  // Enter en el buscador sirve para cargar sin soltar el teclado: "abs" y Enter marca los frenos ABS.
  // Solo marca si no hay dudas, o sea si coincide el nombre justo o quedo un solo resultado.
  function onEnter() {
    if (!text) return;
    const item = findEquipment(text) || (found.length === 1 ? found[0] : undefined);
    if (item) {
      if (!marked.includes(item.id)) toggle(item.id);
      setQuery("");
    } else if (!found.length) {
      addExtra(text);
    }
  }

  // Trae los autos que ya tienen equipamiento y pone primero los mas parecidos: 2 puntos si es la
  // misma marca y modelo, 1 si es la misma marca. Los modelos se comparan por la primera palabra
  // porque suelen tener la version pegada, por ejemplo "Corolla" y "Corolla 1.8 Xli Mt".
  async function openCopy() {
    if (sources) return setSources(null);
    setLoading(true);
    try {
      const cars = await fetch("/api/cars", { cache: "no-store" }).then(readJson);
      const model = (d: VehicleData) => normalize(String(d.modelName || "")).split(" ")[0];
      const score = (d: VehicleData) => (d.brand !== data.brand ? 0 : model(d) && model(d) === model(data) ? 2 : 1);
      setSources(
        (Array.isArray(cars) ? cars : [])
          .filter((c: VehicleData) => c.uuid !== data.uuid && (c.equipment?.length || c.extras?.length))
          .sort((a: VehicleData, b: VehicleData) => score(b) - score(a))
      );
    } catch {
      toast({ description: "No se pudieron traer los otros autos.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }

  // Copiar suma a lo que ya estaba marcado, no lo reemplaza, asi no se pierde nada de lo cargado.
  function copyFrom(car: VehicleData) {
    const nextIds = cleanEquipment([...marked, ...(car.equipment || [])]);
    const nextExtras = [...new Set([...extras, ...(car.extras || [])])];
    const added = nextIds.length + nextExtras.length - total;
    onChange("equipment", nextIds);
    onChange("extras", nextExtras);
    setSources(null);
    toast({
      description: added ? `${added === 1 ? "Se agregó 1 ítem" : `Se agregaron ${added} ítems`}. Revisá que este auto los tenga.` : "No había nada nuevo para copiar de ese auto.",
    });
  }

  if (preview) {
    const groups = groupEquipment(marked, extras);
    if (!groups.length) return null;
    return (
      <section className="gf-card" style={{ marginTop: 20 }}>
        <h2>Equipamiento</h2>
        <div className="gf-eq-groups">
          {groups.map((g) => (
            <div key={g.title}>
              <h3 className="gf-eq-title">{g.title}</h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>{g.items.join(", ")}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className={`gf-card gf-eq${changed ? " is-changed" : ""}`} style={{ marginTop: 20 }}>
      <div className="gf-eq-head">
        <h2>
          Equipamiento <span className="num gf-eq-count">{total === 1 ? "1 ítem" : `${total} ítems`}</span>
        </h2>
        <button type="button" className="gf-btn sm" onClick={openCopy} disabled={loading} aria-expanded={!!sources}>
          <Copy size={14} aria-hidden="true" /> {loading ? "Buscando" : "Copiar de otro auto"}
        </button>
      </div>

      {sources && (
        <div className="gf-eq-copy">
          {sources.length === 0 ? (
            <p>Todavía no hay otro auto con equipamiento cargado.</p>
          ) : (
            sources.map((c) => {
              const n = (c.equipment?.length || 0) + (c.extras?.length || 0);
              return (
                <button key={c.uuid} type="button" onClick={() => copyFrom(c)}>
                  <span className="num">
                    {c.name} {c.year}
                  </span>
                  <span className="num">{n === 1 ? "1 ítem" : `${n} ítems`}</span>
                </button>
              );
            })
          )}
        </div>
      )}

      <div className="gf-eq-search">
        <Search size={16} aria-hidden="true" />
        <input
          className="gf-input"
          aria-label="Buscar o agregar equipamiento"
          placeholder="Buscar o agregar otro"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            onEnter();
          }}
        />
        {query && (
          <button type="button" className="gf-icon-btn" aria-label="Borrar búsqueda" onClick={() => setQuery("")}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* El boton para agregar un extra se ofrece aunque haya resultados parecidos, porque "cuero
          perforado" no es ninguno de los tapizados de la lista. Si es justo un item del catalogo, no. */}
      {text && !findEquipment(text) && (
        <button type="button" className="gf-btn sm" style={{ marginBottom: 16 }} onClick={() => addExtra(text)}>
          Agregar &quot;{text}&quot; como extra
        </button>
      )}

      <div className="gf-eq-groups">
        {EQUIPMENT_GROUPS.map((group) => {
          const items = found.filter((e) => e.group === group);
          if (!items.length) return null;
          return (
            <div key={group} role="group" aria-label={group}>
              <h3 className="gf-eq-title">{group}</h3>
              <div className="gf-chips">
                {items.map((e) => (
                  <button key={e.id} type="button" role="checkbox" aria-checked={marked.includes(e.id)} onClick={() => toggle(e.id)}>
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        {extras.length > 0 && (
          <div role="group" aria-label="Extras">
            <h3 className="gf-eq-title">Extras</h3>
            <div className="gf-chips">
              {extras.map((e) => (
                <button key={e} type="button" className="gf-eq-extra" aria-label={`Quitar ${e}`} onClick={() => onChange("extras", extras.filter((x) => x !== e))}>
                  {e} <X size={14} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

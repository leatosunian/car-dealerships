import { describe, expect, it } from "vitest";
import { pickEditable } from "./editable";
import { cleanEquipment, EQUIPMENT, findEquipment, groupEquipment, matchesSearch, normalize } from "./equipment";
import { migrateCar } from "./migrate";
import { currentMonth, formatMonth, isPastMonth, parseMonth } from "./month";
import { FUELS, gearboxFamily, labelOf, typeLabel } from "./options";

describe("fechas de mes y año", () => {
  it("entiende las escritas a mano", () => {
    expect(parseMonth("Mayo 2027")).toBe("2027-05");
    expect(parseMonth("abril de 2026")).toBe("2026-04");
    expect(parseMonth("Setiembre 2026")).toBe("2026-09");
    expect(parseMonth("sep 2026")).toBe("2026-09");
    expect(parseMonth("03/2025")).toBe("2025-03");
    expect(parseMonth("20/10/2024")).toBe("2024-10");
    expect(parseMonth("2027-3")).toBe("2027-03");
  });
  it("no adivina cuando no esta claro", () => {
    for (const t of ["cuando venza", "05/27", "13/2025", "2025", "209000", "", "ma 2027"]) expect(parseMonth(t)).toBeNull();
  });
  it("las muestra en castellano", () => {
    expect(formatMonth("2027-03")).toBe("marzo 2027");
    expect(formatMonth("cualquier cosa")).toBe("cualquier cosa");
  });
  it("usa el mes de Argentina y no el de UTC", () => {
    // 1 de enero a las 2 de la mañana en UTC todavia es 31 de diciembre a las 23 en Argentina.
    expect(currentMonth(new Date("2027-01-01T02:00:00Z"))).toBe("2026-12");
  });
  it("una VTV sirve hasta el ultimo dia de su mes", () => {
    expect(isPastMonth("2027-03", new Date("2027-03-31T15:00:00Z"))).toBe(false);
    expect(isPastMonth("2027-03", new Date("2027-04-01T15:00:00Z"))).toBe(true);
  });
});

describe("equipamiento", () => {
  it("no tiene ids, nombres ni alias repetidos", () => {
    const names = EQUIPMENT.flatMap((e) => [normalize(e.label), ...(e.aliases || [])]);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    expect(new Set(EQUIPMENT.map((e) => e.id)).size).toBe(EQUIPMENT.length);
    // Un alias con tilde o mayuscula nunca se encontraria.
    for (const e of EQUIPMENT) for (const a of e.aliases || []) expect(normalize(a)).toBe(a);
  });
  it("encuentra por nombre y por alias, pero no adivina", () => {
    expect(findEquipment("Cámara trasera")?.id).toBe("WITH_BACKUP_CAMERA");
    expect(findEquipment(" ABS ")?.id).toBe("HAS_ABS_BRAKES");
    expect(findEquipment("Airbags")).toBeUndefined();
  });
  it("busca por una parte de la palabra", () => {
    expect(EQUIPMENT.filter((e) => matchesSearch(e, "cuero")).map((e) => e.id)).toEqual(["HAS_LEATHER_UPHOLSTERY", "HAS_SEMI_LEATHER_UPHOLSTERY"]);
  });
  it("descarta lo desconocido y ordena siempre igual", () => {
    expect(cleanEquipment(["HAS_USB", "INVENTO", "HAS_ABS_BRAKES", "HAS_USB"])).toEqual(["HAS_ABS_BRAKES", "HAS_USB"]);
    expect(cleanEquipment("HAS_USB")).toEqual([]);
  });
  it("agrupa y saltea los grupos vacios", () => {
    expect(groupEquipment(["HAS_USB"], ["Polarizado"])).toEqual([
      { title: "Multimedia", items: ["USB"] },
      { title: "Además", items: ["Polarizado"] },
    ]);
    expect(groupEquipment(undefined, undefined)).toEqual([]);
  });
});

describe("opciones", () => {
  it("muestra los valores nuevos, los viejos y los desconocidos", () => {
    expect(labelOf(FUELS, "HYBRID")).toBe("Híbrido");
    expect(typeLabel("CABRIO")).toBe("Convertible");
    expect(labelOf(FUELS, "VAPOR")).toBe("VAPOR");
    expect(labelOf(FUELS, null)).toBe("");
  });
  it("junta las automaticas para el filtro de la web", () => {
    expect(gearboxFamily("CVT")).toBe("Automática");
    expect(gearboxFamily("MANUAL")).toBe("Manual");
  });
});

describe("lo que acepta la API", () => {
  it("descarta los campos que no son editables", () => {
    expect(pickEditable({ price: 1, _id: "x", uuid: "y", imagePath: "z", ml: {} })).toEqual({ price: 1 });
  });
  it("emprolija patente, chasis, equipamiento y extras", () => {
    expect(pickEditable({ licensePlate: "ab-123 cd", vinLast6: "8AJ BA3CD-4F012AB34", equipment: ["X", "HAS_USB"], extras: [" Cric ", "", "Cric"] })).toEqual({
      licensePlate: "AB123CD",
      vinLast6: "12AB34",
      equipment: ["HAS_USB"],
      extras: ["Cric"],
    });
  });
});

describe("migracion", () => {
  const old = { kilometers: 100, type: "CABRIO", generalCondition: "Muy buena ", VTVExpDate: "Abril 2026", battery: "20/05/2023", lastestService: "110.000" };
  it("convierte los datos viejos", () => {
    expect(migrateCar(old)).toEqual({
      condition: "USED", type: "CONVERTIBLE", generalCondition: "VERY_GOOD", vtvExpires: "2026-04", batteryDate: "2023-05", serviceKm: 110000,
    });
  });
  it("correrla dos veces no cambia nada mas", () => {
    expect(migrateCar({ ...old, ...migrateCar(old) })).toEqual({});
    const raro = { ...old, battery: "nueva", generalCondition: "joya" };
    expect(migrateCar({ ...raro, ...migrateCar(raro) })).toEqual({});
  });
  it("lo que no entiende va a las notas internas", () => {
    expect(migrateCar({ kilometers: 1, battery: "nueva", lastestService: "2025", internalNotes: "Ojo" }).internalNotes).toBe("Ojo\nBatería: nueva\nÚltimo service: 2025");
  });
  it("separa el equipamiento de los extras", () => {
    const items = [
      { key: "Camara trasera", value: "Si" },
      { key: "Alarma", value: "No" },
      { key: "Airbags", value: "2" },
      { key: "Bluetooth", value: "Sony" },
      { key: "Polarizado", value: "Sí" },
    ];
    const out = migrateCar({ kilometers: 1 }, items);
    expect(out.equipment).toEqual(["WITH_BACKUP_CAMERA", "HAS_BLUETOOTH"]);
    expect(out.extras).toEqual(["Airbags: 2", "Bluetooth: Sony", "Polarizado"]);
  });
  it("un sedan 5 puertas es un hatchback", () => {
    expect(migrateCar({ kilometers: 1, type: "SEDAN5P" }).type).toBe("HATCHBACK");
  });
  it("un auto con 0 km queda como nuevo", () => {
    expect(migrateCar({ kilometers: 0 })).toEqual({ condition: "NEW" });
  });
});

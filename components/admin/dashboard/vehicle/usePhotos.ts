"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { postWithProgress, shrinkImage } from "./upload";

// Una foto tal como la maneja el editor.
// cover: es la portada (vive en el auto, imagePath) o una de la galeria (car_images).
// uuid: el de car_images; la portada no tiene.
// file: solo en el alta, mientras la foto espera a que exista el auto para subirse.
export type Photo = {
  id: string;
  url: string;
  cover: boolean;
  uuid?: string;
  file?: File;
  status: "done" | "queued" | "uploading" | "error";
  progress?: number;
};

let seq = 0;
// id local para las keys de React y las animaciones; no se guarda en ningun lado.
const localId = () => `p${Date.now()}-${seq++}`;

// Logica de fotos del editor de vehiculos.
// carUUID: el uuid del auto si ya existe (edicion) o null en el alta.
// En edicion cada accion pega a la API en el momento. En el alta todo queda en memoria y
// uploadQueued sube la cola entera cuando el auto ya se creo.
// La lista siempre tiene la portada primero y despues la galeria en su orden.
export function usePhotos(carUUID: string | null) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(!!carUUID);
  const [error, setError] = useState<string | null>(null);
  // Copia de photos para leer el valor actual adentro de funciones async sin depender del render.
  const ref = useRef<Photo[]>([]);
  ref.current = photos;

  const update = useCallback((id: string, patch: Partial<Photo>) => {
    setPhotos((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  useEffect(() => {
    if (!carUUID) return;
    let alive = true;
    Promise.all([
      fetch(`/api/cars/${carUUID}`, { cache: "no-store" }).then((r) => r.json()),
      fetch(`/api/gallery/${carUUID}`, { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([car, gallery]) => {
        if (!alive) return;
        const list: Photo[] = [];
        if (car?.imagePath) list.push({ id: "cover", url: car.imagePath, cover: true, status: "done" });
        if (Array.isArray(gallery)) {
          gallery.forEach((g: any) => list.push({ id: g.uuid, uuid: g.uuid, url: g.path, cover: false, status: "done" }));
        }
        setPhotos(list);
      })
      .catch(() => alive && setError("No se pudieron cargar las fotos."))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [carUUID]);

  // Sube un archivo ya achicado. Si el auto no tiene portada va como portada, si no a la galeria.
  async function uploadOne(uuid: string, p: Photo, asCover: boolean) {
    update(p.id, { status: "uploading", progress: 0 });
    const fd = new FormData();
    fd.append("carID", uuid);
    fd.append("gallery_images", p.file!);
    try {
      const res = await postWithProgress(asCover ? "/api/gallery/thumbnail" : "/api/gallery", fd, (progress) => update(p.id, { progress }));
      const created = res?.images?.[0];
      update(p.id, { status: "done", progress: 1, file: undefined, uuid: created?.uuid, url: created?.path || p.url, cover: asCover });
    } catch {
      update(p.id, { status: "error" });
    }
  }

  // Agrega fotos elegidas en el input. Primero se muestran al toque con una url local
  // (URL.createObjectURL) y despues se achican y, si el auto existe, se suben de a una.
  // De a una y no todas juntas para que cada miniatura muestre su propia barra de progreso.
  async function add(files: FileList | File[]) {
    const arr = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!arr.length) return;
    const hadCover = ref.current.some((p) => p.cover);
    const fresh: Photo[] = arr.map((f, i) => ({
      id: localId(),
      url: URL.createObjectURL(f),
      file: f,
      // Si no habia portada, la primera de las nuevas pasa a serlo.
      cover: !hadCover && i === 0,
      status: "queued",
    }));
    setPhotos((ps) => [...ps, ...fresh]);
    for (const p of fresh) {
      const small = await shrinkImage(p.file!);
      p.file = small;
      update(p.id, { file: small });
      if (carUUID) await uploadOne(carUUID, p, p.cover);
    }
  }

  // Se usa en el alta, despues del POST que crea el auto. Sube la portada primero y el resto
  // en el orden de la lista, y al final guarda ese orden en la galeria.
  // onStep avisa por cual va, para el cartel de carga de pantalla completa.
  // Por ejemplo con 9 fotos llama onStep(1, 9), onStep(2, 9) y asi.
  async function uploadQueued(uuid: string, onStep?: (n: number, total: number) => void) {
    const queue = ref.current.filter((p) => p.file && p.status !== "done");
    let n = 0;
    for (const p of queue) {
      onStep?.(++n, queue.length);
      await uploadOne(uuid, p, p.cover);
    }
    await saveOrder(uuid);
  }

  async function saveOrder(uuid = carUUID) {
    if (!uuid) return;
    const uuids = ref.current.filter((p) => !p.cover && p.uuid).map((p) => p.uuid);
    if (!uuids.length) return;
    await fetch("/api/gallery/order", { method: "PUT", body: JSON.stringify({ carID: uuid, uuids }) }).catch(() => null);
  }

  // Pasa una foto de la galeria a portada. En edicion usa /api/gallery/cover, que intercambia
  // las dos fotos (la portada vieja queda en el lugar de la elegida), y aca se hace lo mismo
  // en la lista local para que la pantalla quede igual a lo que guardo el servidor.
  async function makeCover(id: string): Promise<boolean> {
    const list = ref.current;
    const target = list.find((p) => p.id === id);
    if (!target || target.cover) return false;
    // En edicion la foto tiene que estar subida (tener uuid) para poder intercambiarla en el servidor.
    if (carUUID && (!target.uuid || target.status !== "done")) return false;
    const cover = list.find((p) => p.cover);
    const swapped = list.map((p) => {
      if (p.id === id) return cover ? { ...p, url: cover.url, file: cover.file } : null;
      if (p.cover) return { ...p, url: target.url, file: target.file };
      return p;
    }).filter(Boolean) as Photo[];
    const next = cover ? swapped : [{ ...target, cover: true }, ...swapped];
    // ref.current se actualiza a mano y no espera al proximo render porque remove() llama a
    // makeCover y enseguida vuelve a leer la lista.
    ref.current = next;
    setPhotos(next);
    if (!carUUID) return true;
    const r = await fetch("/api/gallery/cover", { method: "PUT", body: JSON.stringify({ carID: carUUID, imageUUID: target.uuid }) }).catch(() => null);
    if (!r || !r.ok) {
      ref.current = list;
      setPhotos(list);
      setError("No se pudo cambiar la portada.");
      return false;
    }
    return true;
  }

  // Borra una foto. La portada no tiene endpoint propio de borrado, asi que si hay galeria
  // primero se sube la siguiente a portada (queda la vieja en la galeria) y se borra esa.
  // Si es la unica foto no se puede borrar: el boton aparece deshabilitado en el gestor.
  async function remove(id: string) {
    const list = ref.current;
    const p = list.find((x) => x.id === id);
    if (!p) return;
    if (!carUUID || p.status !== "done") {
      // Alta, o una foto que todavia no se subio: alcanza con sacarla de la lista.
      const rest = list.filter((x) => x.id !== id);
      if (p.cover && rest.length) rest[0] = { ...rest[0], cover: true };
      setPhotos(rest);
      return;
    }
    if (p.cover) {
      const firstGallery = list.find((x) => !x.cover && x.uuid);
      if (!firstGallery) return;
      // Si el intercambio fallo no se borra nada: borrariamos una foto que no es la que eligieron.
      if (!(await makeCover(firstGallery.id))) return;
      // Despues del intercambio, la portada vieja quedo en el lugar de firstGallery.
      return remove(firstGallery.id);
    }
    ref.current = list.filter((x) => x.id !== id);
    setPhotos(ref.current);
    const r = await fetch(`/api/gallery/getimage/${p.uuid}`, { method: "DELETE" }).catch(() => null);
    if (!r || !r.ok) {
      setPhotos(list);
      setError("No se pudo borrar la foto.");
    }
  }

  // Mueve una foto de la galeria a otra posicion de la galeria. La portada queda fija adelante:
  // para cambiarla esta makeCover. to es el indice dentro de la lista completa (con la portada).
  // Por ejemplo con [portada, a, b, c], move("c", 1) deja [portada, c, a, b].
  function move(id: string, to: number) {
    const list = [...ref.current];
    const from = list.findIndex((p) => p.id === id);
    if (from < 0 || list[from].cover) return;
    const min = list[0]?.cover ? 1 : 0;
    const dest = Math.max(min, Math.min(list.length - 1, to));
    if (dest === from) return;
    const [item] = list.splice(from, 1);
    list.splice(dest, 0, item);
    ref.current = list;
    setPhotos(list);
    saveOrder();
  }

  return { photos, loading, error, setError, add, remove, makeCover, move, uploadQueued };
}

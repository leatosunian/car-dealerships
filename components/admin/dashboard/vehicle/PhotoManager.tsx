"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, ChevronLeft, ChevronRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { Photo } from "./usePhotos";

type Props = {
  open: boolean;
  onClose: () => void;
  photos: Photo[];
  creating: boolean;
  error: string | null;
  onAdd: (files: FileList) => void;
  onRemove: (id: string) => void;
  onCover: (id: string) => void;
  onMove: (id: string, to: number) => void;
};

// Gestor de fotos del editor. En el celular ocupa toda la pantalla y en escritorio es una
// ventana grande encima de la ficha.
// Para ordenar: en escritorio se arrastra con el mouse; en el celular el arrastre nativo del
// navegador no anda con el dedo, asi que cada foto trae flechas para correrla un lugar.
// La portada siempre es la primera y se cambia con la estrella de cualquier otra foto.
export default function PhotoManager({ open, onClose, photos, creating, error, onAdd, onRemove, onCover, onMove }: Props) {
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);
  const uploading = photos.filter((p) => p.status === "uploading" || (p.status === "queued" && !creating)).length;
  const galleryCount = photos.filter((p) => !p.cover).length;

  function pick(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files?.length) onAdd(e.target.files);
    // Se limpia el input para que elegir la misma foto dos veces seguidas vuelva a disparar el cambio.
    e.target.value = "";
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="bd" className="gf-sheet-bd" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            key="pm"
            className="gf-photos"
            role="dialog"
            aria-label="Fotos del vehículo"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
          >
            <header className="gf-photos-h">
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>Fotos</h2>
                <p className="num" style={{ margin: "2px 0 0", fontSize: 13, color: "var(--muted)" }}>
                  {photos.length} {photos.length === 1 ? "foto" : "fotos"}
                  {uploading > 0 ? ` · ${uploading} subiendo` : ""}
                  {creating && photos.length > 0 ? " · se suben al guardar" : ""}
                </p>
              </div>
              <button type="button" className="gf-btn dark sm" onClick={onClose}>
                Listo
              </button>
            </header>

            <div className="gf-photos-body">
              {/* flex y no grid: en escritorio el boton de camara se oculta y el otro tiene que ocupar todo el ancho. */}
              <div style={{ display: "flex", gap: 8 }}>
                {/* capture="environment" abre directo la camara de atras en el celular. En escritorio se ignora y abre el selector de archivos. */}
                <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={pick} />
                <input ref={galRef} type="file" accept="image/*" multiple hidden onChange={pick} />
                <button type="button" className="gf-btn dark gf-only-touch" style={{ minHeight: 60, borderRadius: 16, flex: 1 }} onClick={() => camRef.current?.click()}>
                  <Camera size={18} aria-hidden="true" /> Sacar foto
                </button>
                <button type="button" className="gf-btn" style={{ minHeight: 60, borderRadius: 16, flex: 1 }} onClick={() => galRef.current?.click()}>
                  <ImagePlus size={18} aria-hidden="true" /> Elegir fotos
                </button>
              </div>

              <p style={{ margin: "14px 0 10px", fontSize: 13, color: "var(--muted)" }}>
                La primera es la portada del sitio y de los presupuestos. <span className="gf-only-mouse">Arrastrá para ordenar.</span>
                <span className="gf-only-touch">Usá las flechas para ordenar.</span>
              </p>

              {error && (
                <p role="alert" className="gf-note" style={{ background: "var(--bad-bg)", color: "var(--bad)" }}>
                  {error}
                </p>
              )}

              {photos.length === 0 ? (
                <button
                  type="button"
                  onClick={() => galRef.current?.click()}
                  style={{ width: "100%", minHeight: 180, borderRadius: 20, border: "2px dashed var(--fog)", background: "var(--panel)", font: "inherit", cursor: "pointer", color: "#3a3a38" }}
                >
                  Todavía no hay fotos. Tocá para elegir varias juntas.
                </button>
              ) : (
                <div className="gf-photo-grid">
                  {photos.map((p, i) => (
                    <motion.div
                      key={p.id}
                      layout
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      className={`gf-ph${p.cover ? " is-cover" : ""}${overIdx === i && dragId ? " is-over" : ""}${dragId === p.id ? " is-dragging" : ""}`}
                    >
                      {/* El arrastre nativo va en un div comun y no en el motion.div, porque framer-motion
                          usa onDragStart para sus propios gestos y chocaria con el del navegador. */}
                      <div
                        className="gf-ph-in"
                        draggable={!p.cover}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          setDragId(p.id);
                        }}
                        onDragOver={(e) => {
                          if (!dragId) return;
                          e.preventDefault();
                          if (overIdx !== i) setOverIdx(i);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          // Soltar encima de la portada la reemplaza; en cualquier otra foto, toma su lugar.
                          if (dragId) (p.cover ? onCover(dragId) : onMove(dragId, i));
                          setDragId(null);
                          setOverIdx(null);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOverIdx(null);
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.url} alt={p.cover ? "Portada" : `Foto ${i + 1}`} draggable={false} />
                        {p.cover && <span className="gf-ph-badge">Portada</span>}
                        {(p.status === "uploading" || p.status === "queued") && !creating && (
                          <span className="gf-ph-progress" aria-label="Subiendo">
                            {/* La barra arranca en 4% para que se vea que algo empezo aunque el navegador todavia no haya informado avance. */}
                            <i style={{ width: `${Math.max(4, Math.round((p.progress || 0) * 100))}%` }} />
                          </span>
                        )}
                        {p.status === "error" && <span className="gf-ph-error">No se subió</span>}
                      </div>
                      <div className="gf-ph-tools">
                        {!p.cover && (
                          <>
                            <button type="button" aria-label="Correr a la izquierda" disabled={i <= (photos[0]?.cover ? 1 : 0)} onClick={() => onMove(p.id, i - 1)}>
                              <ChevronLeft size={15} />
                            </button>
                            <button type="button" aria-label="Correr a la derecha" disabled={i === photos.length - 1} onClick={() => onMove(p.id, i + 1)}>
                              <ChevronRight size={15} />
                            </button>
                            <button type="button" aria-label="Usar de portada" onClick={() => onCover(p.id)}>
                              <Star size={15} />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          aria-label="Borrar foto"
                          // La portada solo se puede borrar si hay otra foto para que ocupe su lugar.
                          disabled={p.cover && galleryCount === 0 && !creating}
                          onClick={() => onRemove(p.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

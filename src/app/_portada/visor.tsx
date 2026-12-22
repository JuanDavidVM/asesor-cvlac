"use client";

import { useEffect, useRef } from "react";

import { Icono } from "@/components/iconos";
import type { DestacadoVista } from "@/features/destacados/casos-de-uso";

import { Cara, mesYAnio } from "./carrusel";

/** Al abrir, la tarjeta sale de su lugar, gira y crece hasta mostrar la historia. Al cerrar, vuelve. */
export function Visor({ d, desde, quieto, cerrar }: { d: DestacadoVista; desde: DOMRect; quieto: boolean; cerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const saliendo = useRef(false);

  const vuelo = (al: "abrir" | "cerrar") => {
    const el = hoja.current;
    if (!el || quieto) return null;
    const r = el.getBoundingClientRect();
    const inicio = `translate(${desde.left + desde.width / 2 - (r.left + r.width / 2)}px, ${desde.top + desde.height / 2 - (r.top + r.height / 2)}px) scale(${desde.width / r.width}, ${desde.height / r.height}) rotateY(180deg)`;
    const cuadros = [{ transform: inicio }, { transform: "translate(0, 0) scale(1, 1) rotateY(0deg)" }];
    return el.animate(al === "abrir" ? cuadros : cuadros.reverse(), {
      duration: al === "abrir" ? 760 : 460,
      easing: al === "abrir" ? "cubic-bezier(0.3, 0.9, 0.25, 1)" : "cubic-bezier(0.5, 0, 0.6, 1)",
      fill: "both",
    });
  };

  useEffect(() => {
    const el = dialogo.current;
    if (el && !el.open) el.showModal();
    const a = vuelo("abrir");
    // Sin transformación al terminar: el texto queda nítido y se puede desplazar.
    a?.finished.then(() => a.cancel()).catch(() => undefined);
    const previo = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previo;
      a?.cancel();
      el?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function salir() {
    if (saliendo.current) return;
    saliendo.current = true;
    dialogo.current?.setAttribute("data-saliendo", "");
    const a = vuelo("cerrar");
    if (a) a.finished.then(cerrar).catch(cerrar);
    else cerrar();
  }

  return (
    <dialog
      ref={dialogo}
      className="p-visor"
      aria-label={d.titulo}
      onCancel={(e) => {
        e.preventDefault();
        salir();
      }}
      onClick={(e) => {
        if (e.target === dialogo.current) salir();
      }}
    >
      <div className="p-visor-hoja" ref={hoja}>
        <div className="p-visor-atras" aria-hidden="true">
          <Cara d={d} />
        </div>
        <div className="p-visor-frente" data-clase={d.clase}>
          <div className="p-visor-imagen">
            {d.tieneImagen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/destacados/${d.id}`} alt={`Imagen de ${d.titulo}`} />
            ) : (
              <Cara d={d} />
            )}
          </div>
          <div className="p-visor-texto">
            <p>{[d.lugar, mesYAnio(d.fecha)].filter(Boolean).join(", ")}</p>
            <h3>{d.titulo}</h3>
            {d.autores ? <p>{d.autores}</p> : null}
            {d.descripcion ? <p>{d.descripcion}</p> : null}
            {d.enlace?.startsWith("https://") ? (
              <a href={d.enlace} target="_blank" rel="noopener noreferrer" className="p-boton">
                {d.clase === "articulo" ? "Leer el artículo" : "Saber más"}
              </a>
            ) : null}
          </div>
          <button type="button" className="p-visor-cerrar" onClick={salir} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </div>
      </div>
    </dialog>
  );
}

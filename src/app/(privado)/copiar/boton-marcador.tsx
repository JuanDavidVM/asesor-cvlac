"use client";

import { useEffect, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import { Marca } from "@/components/ui";

import type { Boton } from "./usar-bot";

/** El botón que se arrastra una vez a la barra de marcadores, y la prueba de que quedó. */
export function BotonMarcador({ marcador, boton, recordar }: { marcador: string; boton: Boton; recordar: (v: boolean) => void }) {
  const enlace = useRef<HTMLAnchorElement>(null);
  const [pista, setPista] = useState(false);
  const [otraVez, setOtraVez] = useState(false);
  const mostrar = boton === "no" || boton === "viejo" || otraVez;
  useEffect(() => {
    // React no deja escribir direcciones `javascript:`. Esta es nuestra y no lleva datos de nadie.
    if (marcador) enlace.current?.setAttribute("href", `javascript:${encodeURIComponent(marcador.replaceAll("__ORIGEN__", window.location.origin))}`);
  }, [marcador, mostrar]);

  const ponerOtraVez = (
    <button type="button" className="enlace" onClick={() => setOtraVez(true)}>
      Ponerlo otra vez
    </button>
  );

  return (
    <>
      {boton === "comprobado" && !otraVez ? (
        <>
          <p className="boton-listo" role="status">
            <Icono nombre="listo" tamano={18} />
            Tu botón funciona
          </p>
          {/* Ninguna página puede ver la barra: si lo quitan, no hay cómo saberlo. */}
          <p className="boton-quitado">¿Lo quitaste de la barra? {ponerOtraVez}</p>
        </>
      ) : boton === "puesto" && !otraVez ? (
        <p className="asis-pista" role="status">
          Ya está en tu barra. ¿No lo ves? {ponerOtraVez}
        </p>
      ) : boton === "viejo" ? (
        <p className="asis-pista" role="status">
          El que tienes es de una versión anterior. Cámbialo por este una última vez: de aquí en adelante se actualiza solo.
        </p>
      ) : null}
      {mostrar ? (
        <div className="fila">
          <a
            ref={enlace}
            className="asis-boton"
            draggable
            aria-disabled={!marcador || undefined}
            onClick={(e) => {
              e.preventDefault();
              setPista(true);
            }}
            onDragStart={(e) => {
              // Sin la dirección lista se guardaría un marcador vacío.
              if (!enlace.current?.getAttribute("href")) e.preventDefault();
            }}
            onDragEnd={(e) => {
              // «none» es que se soltó donde no era.
              if (e.dataTransfer.dropEffect === "none") return setPista(true);
              setPista(false);
              setOtraVez(false);
              recordar(true);
            }}
          >
            <Marca tamano={22} />
            Llenar con Trayecta
          </a>
          <button
            type="button"
            className="btn btn-fantasma btn-sm"
            onClick={() => {
              setOtraVez(false);
              // Si ya se comprobó, sigue comprobado.
              if (boton !== "comprobado") recordar(true);
            }}
          >
            Ya lo tengo
          </button>
        </div>
      ) : null}
      {pista && mostrar ? (
        <p className="asis-pista" role="status">
          Mantenlo presionado y suéltalo en la barra de marcadores. Si no la ves, usa <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>B</kbd>.
        </p>
      ) : null}
    </>
  );
}

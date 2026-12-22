"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Icono } from "@/components/iconos";

/**
 * Lámina: el detalle que entra por el lado y, en celular, sube como hoja.
 *
 * Usa `<dialog>` nativo: el foco queda dentro, Escape cierra y al salir el foco
 * vuelve a donde estaba. `antesDeCerrar` puede impedir el cierre.
 */
export function Lamina({
  titulo,
  encabezado,
  cerrar,
  antesDeCerrar,
  sinGuardar,
  ancha = false,
  children,
}: {
  titulo: string;
  /** Lo que se pinta arriba. Si no se da, se usa el título. */
  encabezado?: ReactNode;
  cerrar: () => void;
  antesDeCerrar?: () => boolean;
  /** Si trae texto, cerrar pide confirmar aquí mismo. El aviso nativo no sale en todos los navegadores. */
  sinGuardar?: string | false;
  ancha?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const [saliendo, setSaliendo] = useState(false);
  const [pregunta, setPregunta] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    const previo = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = previo;
      d?.close();
    };
  }, []);

  function pedirCierre(seguro = false) {
    if (saliendo || (antesDeCerrar && !antesDeCerrar())) return;
    if (sinGuardar && !seguro) return setPregunta(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return cerrar();
    setSaliendo(true);
    window.setTimeout(cerrar, 200);
  }

  return (
    <dialog
      ref={ref}
      className={`lamina ${ancha ? "lamina-ancha" : ""}`}
      data-saliendo={saliendo || undefined}
      aria-labelledby={idTitulo}
      onCancel={(e) => {
        e.preventDefault();
        pedirCierre();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) pedirCierre();
      }}
    >
      <div className="lamina-interior">
        <header className="lamina-cabeza">
          <h2 id={idTitulo} className={encabezado ? "sr-only" : undefined}>
            {titulo}
          </h2>
          {encabezado}
          <button type="button" className="boton-icono" onClick={() => pedirCierre()} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </header>
        {pregunta && sinGuardar ? (
          <div className="lamina-pregunta" role="alertdialog" aria-label={sinGuardar}>
            <span>{sinGuardar}</span>
            <button type="button" className="btn btn-fantasma btn-sm" autoFocus onClick={() => setPregunta(false)}>
              Seguir aquí
            </button>
            <button type="button" className="btn btn-peligro btn-sm" onClick={() => pedirCierre(true)}>
              Cerrar sin guardar
            </button>
          </div>
        ) : null}
        <div className="lamina-cuerpo">{children}</div>
      </div>
    </dialog>
  );
}

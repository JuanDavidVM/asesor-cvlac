"use client";

import { useEffect, useRef } from "react";

import { DatosDeGrupo } from "@/components/grupo";
import { Icono } from "@/components/iconos";
import { useInvestigacion } from "@/components/investigacion";
import { nombreCategoria, type FichaDeGrupo } from "@/features/grupos/grupos";

/** La ficha de un grupo: crece desde su tarjeta y vuelve a ella al cerrar. */
export function FichaGrupo({ grupo: g, desde, quieto, cambiar, cerrar }: { grupo: FichaDeGrupo; desde: () => DOMRect | undefined; quieto: boolean; cambiar: (g: FichaDeGrupo) => void; cerrar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const cerrando = useRef(false);
  const { grupos } = useInvestigacion();
  /** El siguiente o el anterior, en círculo. */
  const vecino = (de: FichaDeGrupo, paso: number) => grupos[(grupos.findIndex((x) => x.clave === de.clave) + paso + grupos.length) % grupos.length]!;

  function cuadros(): Keyframe[] | null {
    const de = desde();
    const a = ref.current?.getBoundingClientRect();
    if (quieto || !de || !a?.width) return null;
    return [{ transform: `translate(${de.left + de.width / 2 - a.left - a.width / 2}px, ${de.top + de.height / 2 - a.top - a.height / 2}px) scale(${de.width / a.width}, ${de.height / a.height})`, opacity: 0 }, { opacity: 1, offset: 0.45 }, { transform: "none", opacity: 1 }];
  }
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    const previo = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const k = cuadros();
    if (k) d.animate(k, { duration: 440, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    return () => {
      document.documentElement.style.overflow = previo;
      d.close();
    };
    // Solo al abrir: pasar de un grupo a otro no vuelve a crecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function salir() {
    if (cerrando.current) return;
    cerrando.current = true;
    const k = cuadros();
    if (!k) return cerrar();
    ref.current!.animate(k.reverse().map((x) => ({ ...x, offset: x.offset ? 1 - (x.offset as number) : undefined }) as Keyframe), { duration: 260, easing: "cubic-bezier(0.4, 0, 0.6, 1)", fill: "forwards" }).onfinish = cerrar;
  }

  return (
    <dialog
      ref={ref}
      className="g-ficha"
      aria-labelledby="g-ficha-nombre"
      onCancel={(e) => {
        e.preventDefault();
        salir();
      }}
      onClick={(e) => {
        if (e.target === ref.current) salir();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") cambiar(vecino(g, 1));
        if (e.key === "ArrowLeft") cambiar(vecino(g, -1));
      }}
    >
      <div className="g-ficha-caja">
        <header key={g.clave} data-cat={g.categoria ?? "?"}>
          <span className="g-ficha-letra" aria-hidden="true">
            {g.categoria ?? "Nuevo"}
          </span>
          <div>
            <h2 id="g-ficha-nombre">{g.nombre}</h2>
            {g.completo ? <p>{g.completo}</p> : null}
            <p>{nombreCategoria(g.categoria)}</p>
          </div>
        </header>
        <div className="g-ficha-cuerpo" key={`${g.clave}-c`} tabIndex={-1}>
          <DatosDeGrupo grupo={g} />
        </div>
        <nav aria-label="Otros grupos">
          <button type="button" onClick={() => cambiar(vecino(g, -1))} aria-label={`Anterior: ${vecino(g, -1).nombre}`}>
            <Icono nombre="volver" />
          </button>
          <button type="button" onClick={() => cambiar(vecino(g, 1))} aria-label={`Siguiente: ${vecino(g, 1).nombre}`}>
            <Icono nombre="seguir" />
          </button>
          <button type="button" onClick={salir} aria-label="Cerrar">
            <Icono nombre="cerrar" />
          </button>
        </nav>
      </div>
    </dialog>
  );
}

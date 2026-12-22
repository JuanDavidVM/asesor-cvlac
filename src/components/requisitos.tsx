import Link from "next/link";

import type { Requisito } from "@/features/grupos/minciencias";

import { Icono } from "./iconos";

const NOMBRE = { cumple: "Cumple", falta: "Falta", revisar: "Revísalo" } as const;

/** Requisitos oficiales, uno por renglón. Se distinguen por icono y palabra, no solo por color. */
export function Requisitos({ lista }: { lista: Requisito[] }) {
  return (
    <ul className="requisitos">
      {lista.map((r) => (
        <li key={r.texto} data-estado={r.estado}>
          <span className="requisito-icono" aria-hidden="true">
            <Icono nombre={r.estado === "cumple" ? "listo" : r.estado === "falta" ? "mas" : "ayuda"} tamano={17} />
          </span>
          <div>
            <b>{r.texto}</b>
            {r.estado !== "cumple" && r.ayuda ? <span>{r.ayuda}</span> : null}
            {r.estado === "falta" && r.href ? <Link href={r.href}>{r.porLlevar ? `Tienes ${r.porLlevar} más en Trayecta: llévalos a CvLAC` : r.href === "/copiar" ? "Llevarlo a CvLAC" : "Agregar"}</Link> : null}
          </div>
          <span className="requisito-estado">{r.pide !== undefined && r.estado === "falta" ? `${r.tiene} de ${r.pide}` : NOMBRE[r.estado]}</span>
        </li>
      ))}
    </ul>
  );
}

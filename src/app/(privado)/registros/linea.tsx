"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { tipoPorClave } from "@/features/registros/catalogo";

import { FilaRegistro } from "./espacio";

const PUNTOS = 5;

/** Un punto por registro, apilado en su año. Tocar un año muestra los suyos. */
export function LineaDeTiempo({ registros, onAbrir }: { registros: RegistroVista[]; onAbrir: (id: string, campo: string | null) => void }) {
  const columnas = useMemo(() => {
    const anios = registros.flatMap((r) => (r.anio === null ? [] : [r.anio]));
    const hasta = Math.max(new Date().getFullYear(), ...anios);
    const desde = anios.length ? Math.min(...anios) : hasta;
    const lista: { clave: string; nombre: string; items: RegistroVista[] }[] = [];
    for (let a = desde; a <= hasta; a++) lista.push({ clave: String(a), nombre: String(a), items: registros.filter((r) => r.anio === a) });
    const sin = registros.filter((r) => r.anio === null);
    if (sin.length) lista.push({ clave: "sin", nombre: "Sin fecha", items: sin });
    return lista;
  }, [registros]);
  const [elegido, setElegido] = useState<string | null>(null);
  const actual = columnas.find((c) => c.clave === elegido && c.items.length) ?? [...columnas].reverse().find((c) => c.clave !== "sin" && c.items.length) ?? columnas.at(-1);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Lo más reciente queda a la vista cuando la línea no cabe.
    if (caja.current) caja.current.scrollLeft = caja.current.scrollWidth;
  }, []);

  return (
    <>
      <div className="linea-tiempo" ref={caja} role="group" aria-label="Años">
        {columnas.map((c, i) => (
          <button key={c.clave} type="button" className="columna-anio" aria-pressed={actual?.clave === c.clave} onClick={() => setElegido(c.clave)} disabled={!c.items.length} aria-label={`${c.nombre}: ${c.items.length}`}>
            {c.items.length > PUNTOS ? <span aria-hidden="true">+{c.items.length - PUNTOS + 1}</span> : null}
            {c.items.slice(0, c.items.length > PUNTOS ? PUNTOS - 1 : PUNTOS).map((r, j) => (
              <span key={r.id} className="punto" style={{ animationDelay: `${i * 50 + j * 40}ms` }}>
                <Icono nombre={r.tipo} />
              </span>
            ))}
            <span className="anio">{c.nombre}</span>
          </button>
        ))}
      </div>
      <ul className="renglones" key={actual?.clave}>
        {actual?.items.map((r) => (
          <li key={r.id}>
            <FilaRegistro registro={r} onAbrir={() => onAbrir(r.id, r.anio === null ? (tipoPorClave(r.tipo)?.campos.find((c) => c.tipo === "mes")?.clave ?? null) : null)} />
          </li>
        ))}
      </ul>
    </>
  );
}

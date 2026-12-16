"use client";

import { useMemo, useState } from "react";

import { ListaEvidencias } from "@/components/evidencias/lista-evidencias";
import { NOMBRES_TIPO_REGISTRO, TIPOS_REGISTRO, type TipoRegistro } from "@/features/comun/registros";
import type { Evidencia } from "@/features/evidencias/casos-de-uso";

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Todas las evidencias, con filtro por categoría y búsqueda por nombre o registro. */
export function EvidenciasFiltradas({ evidencias }: { evidencias: Evidencia[] }) {
  const [tipo, setTipo] = useState<TipoRegistro | "todas">("todas");
  const [busqueda, setBusqueda] = useState("");

  const conteo = useMemo(() => {
    const c: Record<string, number> = { todas: evidencias.length };
    for (const e of evidencias) c[e.registro.tipo] = (c[e.registro.tipo] ?? 0) + 1;
    return c;
  }, [evidencias]);

  const visibles = useMemo(() => {
    const q = normalizar(busqueda.trim());
    return evidencias.filter(
      (e) => (tipo === "todas" || e.registro.tipo === tipo) && (!q || normalizar(`${e.nombre} ${e.registro.titulo}`).includes(q)),
    );
  }, [evidencias, tipo, busqueda]);

  return (
    <div className="pila">
      <div className="barra-herramientas">
        <input
          className="entrada"
          type="search"
          placeholder="Buscar por archivo o registro…"
          aria-label="Buscar evidencias"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          style={{ flex: "1 1 240px" }}
        />
        <div className="chips" role="group" aria-label="Filtrar por categoría">
          {(["todas", ...TIPOS_REGISTRO] as const)
            .filter((t) => t === "todas" || conteo[t])
            .map((t) => (
              <button key={t} type="button" className="chip" aria-pressed={tipo === t} onClick={() => setTipo(t)}>
                {t === "todas" ? "Todas" : NOMBRES_TIPO_REGISTRO[t]}
                <b>{conteo[t] ?? 0}</b>
              </button>
            ))}
        </div>
      </div>
      {visibles.length === 0 ? (
        <div className="panel vacio">
          <p>Ninguna evidencia coincide con el filtro.</p>
        </div>
      ) : (
        <ListaEvidencias evidencias={visibles} />
      )}
    </div>
  );
}

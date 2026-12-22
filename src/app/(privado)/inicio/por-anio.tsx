import Link from "next/link";

import type { RegistroVista } from "@/features/registros/casos-de-uso";

/** Los últimos seis años de un vistazo. Cada columna abre la línea de tiempo. */
export function PorAnio({ registros }: { registros: RegistroVista[] }) {
  const hasta = new Date().getFullYear();
  const anios = Array.from({ length: 6 }, (_, i) => hasta - 5 + i).map((anio) => {
    const de = registros.filter((r) => r.anio === anio);
    return { anio, total: de.length, listos: de.filter((r) => r.estado === "reportado").length };
  });
  const mayor = Math.max(1, ...anios.map((a) => a.total));
  const enCvlac = Math.round((registros.filter((r) => r.estado === "reportado").length / registros.length) * 100);
  return (
    <section className="por-anio" aria-labelledby="por-anio">
      <div className="bloque-cabeza">
        <h2 id="por-anio">Por año</h2>
        <Link href="/registros?vista=linea" className="btn btn-fantasma btn-sm">
          Ver línea
        </Link>
      </div>
      <div className="por-anio-columnas">
        {anios.map((a) => (
          <Link key={a.anio} href="/registros?vista=linea" aria-label={`${a.anio}: ${a.total} ${a.total === 1 ? "registro" : "registros"}, ${a.listos} en CvLAC`}>
            <b>{a.total || ""}</b>
            <i style={{ height: `${Math.max(4, (a.total / mayor) * 100)}%` }}>
              <u style={{ height: a.total ? `${(a.listos / a.total) * 100}%` : 0 }} />
            </i>
            <span>{a.anio}</span>
          </Link>
        ))}
      </div>
      <p className="sutil">
        <b>{enCvlac} %</b> de tu trayectoria ya está en CvLAC.
      </p>
    </section>
  );
}

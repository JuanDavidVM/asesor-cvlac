import type { Metadata } from "next";
import Link from "next/link";

import { ListaRecordatorios } from "@/components/recordatorios/lista-recordatorios";
import { Aviso } from "@/components/ui";
import { fechaActualColombia } from "@/features/comun/fechas";
import { listarRecordatorios } from "@/features/recordatorios/acciones";

export const metadata: Metadata = { title: "Recordatorios" };
export const dynamic = "force-dynamic";

const VISTAS = [
  { clave: "por-hacer", texto: "Por hacer" },
  { clave: "hechos", texto: "Hechos" },
  { clave: "todos", texto: "Todos" },
] as const;
type Vista = (typeof VISTAS)[number]["clave"];

/** Plazos propios: vencidos y próximos primero; los hechos, aparte. */
export default async function RecordatoriosPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; guardado?: string }>;
}) {
  const { ver, guardado } = await searchParams;
  const vista: Vista = VISTAS.some((v) => v.clave === ver) ? (ver as Vista) : "por-hacer";
  const r = await listarRecordatorios();
  if (!r.ok) {
    return (
      <div className="contenedor">
        <Aviso tipo="error">{r.mensaje}</Aviso>
      </div>
    );
  }

  const { recordatorios, resumen } = r.datos;
  const hoy = fechaActualColombia().iso;
  const visibles = recordatorios.filter((x) =>
    vista === "todos" ? true : vista === "hechos" ? x.estado === "completado" : x.estado !== "completado",
  );
  const conteo: Record<Vista, number> = {
    "por-hacer": resumen.pendiente + resumen.vencido,
    hechos: resumen.completado,
    todos: resumen.total,
  };

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Recordatorios</h1>
          <p>Plazos para reportar, adjuntar soportes o revisar antes de la medición. Si quieres, te avisamos por correo.</p>
        </div>
        <div className="fila">
          <Link className="btn btn-secundario" href="/recordatorios/calendario">
            Ver calendario
          </Link>
          <Link className="btn btn-primario" href="/recordatorios/nuevo">
            Nuevo recordatorio
          </Link>
        </div>
      </div>

      <div className="kpis-4">
        <div className="kpi-tarjeta" data-tono={resumen.vencido ? "rojo" : undefined}>
          <strong>{resumen.vencido}</strong>
          <span>Vencidos</span>
        </div>
        <div className="kpi-tarjeta">
          <strong>{resumen.pendiente}</strong>
          <span>Próximos</span>
        </div>
        <div className="kpi-tarjeta">
          <strong>{resumen.completado}</strong>
          <span>Hechos</span>
        </div>
        <div className="kpi-tarjeta">
          <strong>{resumen.total}</strong>
          <span>En total</span>
        </div>
      </div>

      {resumen.total === 0 ? (
        <div className="panel vacio">
          <p>Aún no tienes recordatorios.</p>
          <Link className="btn btn-primario" href="/recordatorios/nuevo">
            Crear el primero
          </Link>
        </div>
      ) : (
        <div className="pila">
          <nav className="chips" aria-label="Qué recordatorios ver">
            {VISTAS.map((v) => (
              <Link
                key={v.clave}
                className="chip"
                href={v.clave === "por-hacer" ? "/recordatorios" : `/recordatorios?ver=${v.clave}`}
                aria-current={vista === v.clave ? "page" : undefined}
              >
                {v.texto}
                <b>{conteo[v.clave]}</b>
              </Link>
            ))}
          </nav>
          {visibles.length === 0 ? (
            <div className="panel vacio">
              <p>{vista === "hechos" ? "Aún no has marcado ninguno como hecho." : "Nada por hacer. ¡Al día!"}</p>
            </div>
          ) : (
            <ListaRecordatorios recordatorios={visibles} hoy={hoy} guardado={guardado ?? null} agrupar />
          )}
        </div>
      )}
    </div>
  );
}

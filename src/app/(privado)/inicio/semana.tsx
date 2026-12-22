import { cuandoEs, diaLocal } from "@/components/fechas";
import { Icono } from "@/components/iconos";
import type { RecordatorioVista } from "@/features/recordatorios/vista";

const DIAS = ["L", "M", "M", "J", "V", "S", "D"];

/** Esta semana y la siguiente, de un vistazo. Tocar un día abre la agenda ahí. */
export function Semana({
  recordatorios,
  hoy,
  onDia,
  onHecho,
  pendiente,
}: {
  recordatorios: RecordatorioVista[];
  hoy: string;
  onDia: (dia: string | null) => void;
  onHecho: (id: string) => void;
  pendiente: boolean;
}) {
  const base = new Date(`${hoy}T12:00:00`);
  const lunes = -((base.getDay() + 6) % 7);
  const dias = Array.from({ length: 14 }, (_, i) => diaLocal(lunes + i, base));
  const abiertos = recordatorios.filter((x) => !x.completadoEn).sort((a, b) => a.fecha.localeCompare(b.fecha));
  return (
    <section className="semana" aria-labelledby="agenda">
      <div className="bloque-cabeza">
        <h2 id="agenda">{base.toLocaleDateString("es-CO", { month: "long" }).replace(/^./, (l) => l.toUpperCase())}</h2>
        <button type="button" className="btn btn-fantasma btn-sm" onClick={() => onDia(null)}>
          Ver agenda
        </button>
      </div>
      <div className="mes">
        {DIAS.map((d, i) => (
          <span key={i} aria-hidden="true">
            {d}
          </span>
        ))}
        {dias.map((d) => {
          const n = abiertos.filter((x) => x.fecha === d).length;
          return (
            <button
              key={d}
              type="button"
              data-hoy={d === hoy || undefined}
              data-pasado={d < hoy || undefined}
              data-punto={n ? (d < hoy ? "vencido" : "si") : undefined}
              aria-label={`${new Date(`${d}T12:00:00`).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}${n ? `, ${n} ${n === 1 ? "recordatorio" : "recordatorios"}` : ""}`}
              onClick={() => onDia(d)}
            >
              {Number(d.slice(8))}
            </button>
          );
        })}
      </div>
      {abiertos.length ? (
        <ul className="agenda-lista">
          {abiertos.slice(0, 3).map((x) => (
            <li key={x.id}>
              <button type="button" className="casilla" aria-pressed="false" onClick={() => onHecho(x.id)} disabled={pendiente} aria-label={`Marcar como hecho: ${x.titulo}`}>
                <Icono nombre="listo" tamano={15} />
              </button>
              <div>
                <span className="renglon-titulo">{x.titulo}</span>
                <span className="renglon-linea" data-tono={x.fecha < hoy ? "vencido" : undefined}>
                  {cuandoEs(x.fecha, hoy)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sutil">Toca un día para agregar un recordatorio.</p>
      )}
    </section>
  );
}

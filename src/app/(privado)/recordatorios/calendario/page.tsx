import type { Metadata } from "next";
import Link from "next/link";

import {
  analizarMes,
  claveMes,
  cuadriculaMes,
  DIAS_SEMANA,
  mesVecino,
  nombreDia,
  nombreMes,
  porDia,
} from "@/components/recordatorios/calendario";
import { describirPlazo } from "@/components/recordatorios/plazo";
import { Aviso } from "@/components/ui";
import { fechaActualColombia } from "@/features/comun/fechas";
import { listarRecordatorios } from "@/features/recordatorios/acciones";
import type { Recordatorio } from "@/features/recordatorios/casos-de-uso";

export const metadata: Metadata = { title: "Calendario de recordatorios" };
export const dynamic = "force-dynamic";

const ESTADO = { pendiente: "próximo", vencido: "vencido", completado: "hecho" } as const;

/**
 * Los recordatorios del mes en cuadrícula, de lunes a domingo. En pantallas
 * estrechas la cuadrícula se cambia por la agenda de los días con algo. Cada
 * recordatorio abre su ficha; cada día vacío, uno nuevo con esa fecha.
 */
export default async function CalendarioPage({ searchParams }: { searchParams: Promise<{ mes?: string; guardado?: string }> }) {
  const hoy = fechaActualColombia().iso;
  const parametros = await searchParams;
  const mes = analizarMes(parametros.mes, hoy);
  const r = await listarRecordatorios();
  if (!r.ok) {
    return (
      <div className="contenedor">
        <Aviso tipo="error">{r.mensaje}</Aviso>
      </div>
    );
  }

  const prefijo = claveMes(mes);
  const delMes = r.datos.recordatorios.filter((x) => x.fecha.startsWith(prefijo));
  const dias = porDia(delMes);
  const semanas = cuadriculaMes(mes);
  const conRecordatorios = [...dias.keys()].sort();
  const anterior = claveMes(mesVecino(mes, -1));
  const siguiente = claveMes(mesVecino(mes, 1));
  const esEsteMes = prefijo === hoy.slice(0, 7);

  const chip = (x: Recordatorio) => (
    <li key={x.id}>
      <Link
        href={`/recordatorios/${x.id}`}
        className="cal-chip"
        data-estado={x.estado}
        data-resaltada={x.id === parametros.guardado || undefined}
        title={`${x.titulo} · ${describirPlazo(x.fecha, hoy, x.estado)}`}
      >
        <span className="sr-only">{ESTADO[x.estado]}: </span>
        {x.titulo}
      </Link>
    </li>
  );

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Calendario</h1>
          <p>Tus recordatorios por día. Abre uno para editarlo o añadirlo a tu calendario.</p>
        </div>
        <div className="fila">
          <Link className="btn btn-secundario" href="/recordatorios">
            Ver lista
          </Link>
          <Link className="btn btn-primario" href="/recordatorios/nuevo">
            Nuevo recordatorio
          </Link>
        </div>
      </div>

      {parametros.guardado && delMes.some((x) => x.id === parametros.guardado) ? (
        <div style={{ marginBottom: 14 }}>
          <Aviso tipo="ok">Recordatorio guardado.</Aviso>
        </div>
      ) : null}

      <nav className="cal-nav" aria-label="Cambiar de mes">
        <Link className="btn btn-secundario btn-sm" href={`/recordatorios/calendario?mes=${anterior}`} aria-label={`Mes anterior, ${nombreMes(mesVecino(mes, -1))}`}>
          ‹
        </Link>
        <h2 className="cal-titulo" aria-live="polite">
          {nombreMes(mes)}
        </h2>
        <Link className="btn btn-secundario btn-sm" href={`/recordatorios/calendario?mes=${siguiente}`} aria-label={`Mes siguiente, ${nombreMes(mesVecino(mes, 1))}`}>
          ›
        </Link>
        {esEsteMes ? null : (
          <Link className="btn btn-fantasma btn-sm" href="/recordatorios/calendario">
            Hoy
          </Link>
        )}
        <span className="cal-leyenda" aria-hidden="true">
          <i data-estado="vencido" /> Vencido <i data-estado="pendiente" /> Próximo <i data-estado="completado" /> Hecho
        </span>
      </nav>

      <table className="cal-mes">
        <caption className="sr-only">Recordatorios de {nombreMes(mes)}</caption>
        <thead>
          <tr>
            {DIAS_SEMANA.map((d) => (
              <th key={d.corto} scope="col">
                <abbr title={d.largo}>{d.corto}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((semana) => (
            <tr key={semana[0]!.fecha}>
              {semana.map((d) => {
                const lista = d.delMes ? (dias.get(d.fecha) ?? []) : [];
                return (
                  <td key={d.fecha} data-fuera={!d.delMes || undefined} data-hoy={d.fecha === hoy || undefined}>
                    {d.delMes ? (
                      <>
                        <Link
                          className="cal-dia"
                          href={`/recordatorios/nuevo?fecha=${d.fecha}`}
                          aria-label={`${nombreDia(d.fecha)}${d.fecha === hoy ? ", hoy" : ""}: nuevo recordatorio`}
                        >
                          {d.dia}
                        </Link>
                        {lista.length ? <ul className="cal-lista">{lista.map(chip)}</ul> : null}
                      </>
                    ) : (
                      <span className="cal-dia" aria-hidden="true">
                        {d.dia}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <section className="cal-agenda" aria-label={`Agenda de ${nombreMes(mes)}`}>
        {conRecordatorios.length === 0 ? (
          <div className="panel vacio">
            <p>No tienes recordatorios en {nombreMes(mes)}.</p>
          </div>
        ) : (
          conRecordatorios.map((fecha) => (
            <div key={fecha} className="cal-agenda-dia" data-hoy={fecha === hoy || undefined}>
              <h3>
                {nombreDia(fecha)}
                {fecha === hoy ? " · hoy" : ""}
              </h3>
              <ul className="cal-lista">{dias.get(fecha)!.map(chip)}</ul>
            </div>
          ))
        )}
      </section>
    </div>
  );
}

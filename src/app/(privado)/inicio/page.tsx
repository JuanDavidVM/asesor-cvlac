import type { Metadata } from "next";
import Link from "next/link";

import { Aviso, COLOR_FAMILIA, fechaCorta, PildoraEstado } from "@/components/ui";
import { listarEvidencias } from "@/features/evidencias/acciones";
import { listarRecordatorios } from "@/features/recordatorios/acciones";
import { listarRegistros } from "@/features/registros/acciones";
import { FAMILIAS, resumir, tipoPorClave } from "@/features/registros/catalogo";
import { exigirSesionEnRuta } from "@/server/auth/guardia";

export const metadata: Metadata = { title: "Inicio" };
export const dynamic = "force-dynamic";

function saludo(): string {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "America/Bogota" }));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

export default async function InicioPage() {
  const sesion = await exigirSesionEnRuta();
  const [rReg, rRec, rEv] = await Promise.all([listarRegistros(), listarRecordatorios(), listarEvidencias()]);
  const registros = rReg.ok ? rReg.datos.registros : [];
  const recordatorios = rRec.ok ? rRec.datos.recordatorios : [];
  const evidencias = rEv.ok ? rEv.datos.evidencias : [];
  const r = resumir(registros.map((x) => x.estado));
  const hoy = new Date().toISOString().slice(0, 10);
  const proximos = recordatorios.filter((x) => !x.completadoEn).slice(0, 5);
  const porCompletar = registros.filter((x) => x.estado === "pendiente").slice(0, 5);
  const porActualizar = registros.filter((x) => x.estado === "actualizar");
  const sinVincular = evidencias.filter((e) => !e.registroId).length;
  const primerNombre = sesion.nombre.split(/\s+/)[0] || sesion.nombre;
  const error = [rReg, rRec, rEv].find((x) => !x.ok);

  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>
            {saludo()}, <span className="saludo">{primerNombre}</span>
          </h1>
          <p>
            {registros.length
              ? `Llevas ${r.total} ${r.total === 1 ? "registro" : "registros"}; ${r.avance}% está listo o ya en CvLAC.`
              : "Empieza registrando tu primer producto o importa la hoja de Excel donde llevas tu producción."}
          </p>
        </div>
        <div className="fila">
          <Link href="/importar" className="btn btn-secundario">
            Importar Excel
          </Link>
          <Link href="/registros/nuevo" className="btn btn-primario">
            + Nuevo registro
          </Link>
        </div>
      </div>

      {error && !error.ok ? (
        <div style={{ marginBottom: 16 }}>
          <Aviso tipo="error">{error.mensaje}</Aviso>
        </div>
      ) : null}

      <div className="kpis-4">
        <Link href="/registros" className="kpi-tarjeta">
          <strong>{r.total}</strong>
          <span>Registros</span>
        </Link>
        <Link href="/registros?estado=pendiente" className="kpi-tarjeta">
          <strong style={{ color: "var(--ambar)" }}>{r.pendientes}</strong>
          <span>Por completar</span>
        </Link>
        <Link href="/registros?estado=preparado" className="kpi-tarjeta">
          <strong style={{ color: "var(--azul)" }}>{r.preparados}</strong>
          <span>Listos para CvLAC</span>
        </Link>
        <Link href="/registros?estado=reportado" className="kpi-tarjeta">
          <strong style={{ color: "var(--verde)" }}>{r.reportados}</strong>
          <span>Ya en CvLAC</span>
        </Link>
      </div>

      <div className="inicio-rejilla">
        <div className="pila">
          <section className="panel" aria-labelledby="t-avance">
            <div className="seccion-titulo">
              <h2 id="t-avance">Avance por familia</h2>
              <Link href="/trayectoria" className="btn btn-secundario btn-sm">
                Ver mi trayectoria
              </Link>
            </div>
            <div className="pila" style={{ gap: 12 }}>
              {FAMILIAS.map((f) => {
                const de = registros.filter((x) => x.familia === f.clave);
                const listos = de.filter((x) => x.estado === "preparado" || x.estado === "reportado").length;
                const pct = de.length ? Math.round((listos / de.length) * 100) : 0;
                return (
                  <div key={f.clave}>
                    <div className="fila entre" style={{ fontSize: 13.5, marginBottom: 5 }}>
                      <span className="fila" style={{ gap: 8 }}>
                        <i className="punto-familia" style={{ background: COLOR_FAMILIA[f.clave] }} />
                        {f.nombre}
                      </span>
                      <span className="sutil">
                        {listos}/{de.length}
                      </span>
                    </div>
                    <div className="barra" role="img" aria-label={`${f.nombre}: ${pct}% listo`}>
                      <span style={{ width: `${pct}%`, background: COLOR_FAMILIA[f.clave] }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel" aria-labelledby="t-completar">
            <div className="seccion-titulo">
              <h2 id="t-completar">Para completar</h2>
              <Link href="/registros?estado=pendiente" className="btn btn-secundario btn-sm">
                Ver todos
              </Link>
            </div>
            {porCompletar.length ? (
              <ul className="lista-simple">
                {porCompletar.map((x) => (
                  <li key={x.id}>
                    <span className="codigo">{x.codigo}</span>
                    <span className="crece">
                      <Link href={`/registros?abrir=${x.id}`} className="recorte" style={{ color: "var(--tinta)", fontWeight: 550 }}>
                        {x.titulo}
                      </Link>
                      <span className="fila" style={{ gap: 6, marginTop: 4 }}>
                        {x.faltantes.map((f) => (
                          <Link
                            key={f.clave}
                            className="faltante"
                            href={`/registros?abrir=${x.id}${f.clave === "_soporte" ? "" : `&campo=${f.clave}`}`}
                            title={f.clave === "_soporte" ? "Abrir el registro para subir su soporte" : `Completar ${f.etiqueta}`}
                          >
                            {f.etiqueta}
                          </Link>
                        ))}
                      </span>
                    </span>
                    <PildoraEstado estado={x.estado} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted" style={{ fontSize: 14 }}>
                {registros.length ? "Nada pendiente: todos tus registros tienen lo que pide CvLAC." : "Aún no tienes registros."}
              </p>
            )}
          </section>
        </div>

        <div className="pila">
          {porActualizar.length ? (
            <Aviso tipo="info">
              <span>
                <b>{porActualizar.length}</b> {porActualizar.length === 1 ? "registro cambió" : "registros cambiaron"} después de reportarlos.{" "}
                <Link href="/registros?estado=actualizar">Actualízalos en CvLAC</Link>.
              </span>
            </Aviso>
          ) : null}
          <section className="panel" aria-labelledby="t-rec">
            <div className="seccion-titulo">
              <h2 id="t-rec">Próximos recordatorios</h2>
              <Link href="/recordatorios" className="btn btn-secundario btn-sm">
                Todos
              </Link>
            </div>
            {proximos.length ? (
              <ul className="lista-simple">
                {proximos.map((x) => (
                  <li key={x.id}>
                    <span className="crece">
                      <span className="recorte" style={{ fontWeight: 550 }}>
                        {x.titulo}
                      </span>
                      <span className="sutil">
                        {x.registroCodigo ? `${x.registroCodigo} · ` : ""}
                        {x.fecha < hoy ? <b style={{ color: "var(--rojo)" }}>Vencido · {fechaCorta(x.fecha)}</b> : fechaCorta(x.fecha)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted" style={{ fontSize: 14 }}>
                Sin recordatorios abiertos.
              </p>
            )}
          </section>
          <section className="panel" aria-labelledby="t-ev">
            <div className="seccion-titulo">
              <h2 id="t-ev">Evidencias</h2>
              <Link href="/evidencias" className="btn btn-secundario btn-sm">
                Abrir
              </Link>
            </div>
            <p style={{ fontSize: 14 }}>
              <b>{evidencias.length}</b> {evidencias.length === 1 ? "soporte guardado" : "soportes guardados"}
              {sinVincular ? (
                <>
                  , <b style={{ color: "var(--ambar)" }}>{sinVincular}</b> sin vincular a un registro.
                </>
              ) : "."}
            </p>
            {registros.filter((x) => x.faltantes.some((f) => f.clave === "_soporte")).length ? (
              <p className="sutil" style={{ marginTop: 6 }}>
                {registros.filter((x) => x.faltantes.some((f) => f.clave === "_soporte")).length} registros esperan su soporte.
              </p>
            ) : null}
          </section>
          <section className="panel" aria-labelledby="t-rec2">
            <div className="seccion-titulo">
              <h2 id="t-rec2">Recientes</h2>
            </div>
            <ul className="lista-simple">
              {registros.slice(0, 4).map((x) => (
                <li key={x.id}>
                  <i className="punto-familia" style={{ background: COLOR_FAMILIA[x.familia] }} />
                  <span className="crece">
                    <Link href={`/registros?abrir=${x.id}`} className="recorte" style={{ color: "var(--tinta)" }}>
                      {x.titulo}
                    </Link>
                    <span className="sutil">
                      {tipoPorClave(x.tipo)?.nombre ?? x.tipo} · {fechaCorta(x.actualizadoEn)}
                    </span>
                  </span>
                </li>
              ))}
              {!registros.length ? <li className="muted">Aquí verás lo último que guardes.</li> : null}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

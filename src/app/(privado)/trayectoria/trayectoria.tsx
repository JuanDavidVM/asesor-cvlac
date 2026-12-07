"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { COLOR_FAMILIA, PildoraEstado } from "@/components/ui";
import { FAMILIAS, tipoPorClave } from "@/features/registros/catalogo";
import type { RegistroVista } from "@/features/registros/casos-de-uso";

export function Trayectoria({ registros }: { registros: RegistroVista[] }) {
  const [vista, setVista] = useState<"linea" | "mapa">("linea");
  const [rango, setRango] = useState<"5" | "toda">("5");
  const [familia, setFamilia] = useState("");

  const actual = new Date().getFullYear();
  const conAnio = registros.filter((r) => r.anio !== null && (!familia || r.familia === familia));
  const sinAnio = registros.filter((r) => r.anio === null && (!familia || r.familia === familia));
  const primero = conAnio.reduce((m, r) => Math.min(m, r.anio!), actual);
  const desde = rango === "5" ? actual - 4 : primero;
  const anios = useMemo(() => Array.from({ length: actual - desde + 1 }, (_, i) => actual - i), [actual, desde]);
  const enRango = conAnio.filter((r) => r.anio! >= desde);
  const maximo = Math.max(1, ...FAMILIAS.flatMap((f) => anios.map((a) => enRango.filter((r) => r.familia === f.clave && r.anio === a).length)));

  if (!registros.length) {
    return (
      <div className="registros vacio">
        <h3>Tu trayectoria está vacía</h3>
        <p>Cuando guardes registros con fecha, aquí verás cómo crece año por año.</p>
        <Link href="/registros/nuevo" className="btn btn-primario" style={{ marginTop: 14 }}>
          Crear el primero
        </Link>
      </div>
    );
  }

  return (
    <div className="pila">
      <div className="barra-herramientas">
        <div className="chips" role="group" aria-label="Vista">
          <button type="button" className="chip" aria-pressed={vista === "linea"} onClick={() => setVista("linea")}>
            Línea de tiempo
          </button>
          <button type="button" className="chip" aria-pressed={vista === "mapa"} onClick={() => setVista("mapa")}>
            Mapa por año
          </button>
        </div>
        <div className="chips" role="group" aria-label="Rango">
          <button type="button" className="chip" aria-pressed={rango === "5"} onClick={() => setRango("5")}>
            Últimos 5 años
          </button>
          <button type="button" className="chip" aria-pressed={rango === "toda"} onClick={() => setRango("toda")}>
            Toda ({primero}–{actual})
          </button>
        </div>
        <select className="entrada" style={{ width: "auto" }} value={familia} onChange={(e) => setFamilia(e.target.value)} aria-label="Familia">
          <option value="">Todas las familias</option>
          {FAMILIAS.map((f) => (
            <option key={f.clave} value={f.clave}>
              {f.nombre}
            </option>
          ))}
        </select>
      </div>

      {vista === "linea" ? (
        <div className="panel">
          <div className="linea">
            {anios.map((a) => {
              const de = enRango.filter((r) => r.anio === a);
              return (
                <section key={a} className="linea-anio" aria-label={String(a)}>
                  <h3>
                    {a} <span className="sutil">· {de.length}</span>
                  </h3>
                  {de.length ? (
                    <ul className="lista-simple">
                      {de.map((r) => (
                        <li key={r.id} style={{ padding: "8px 0" }}>
                          <i className="punto-familia" style={{ background: COLOR_FAMILIA[r.familia] }} />
                          <span className="crece">
                            <Link href={`/registros?abrir=${r.id}`} className="recorte" style={{ color: "var(--tinta)", fontWeight: 550 }}>
                              {r.titulo}
                            </Link>
                            <span className="sutil">
                              {r.codigo} · {tipoPorClave(r.tipo)?.nombre ?? r.tipo}
                            </span>
                          </span>
                          <PildoraEstado estado={r.estado} />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="sutil">Sin registros este año.</p>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="panel desplazable">
          <div className="mapa" style={{ gridTemplateColumns: `180px repeat(${anios.length}, minmax(44px, 1fr))`, minWidth: 180 + anios.length * 48 }}>
            <span />
            {[...anios].reverse().map((a) => (
              <span key={a} className="mono sutil" style={{ textAlign: "center" }}>
                {a}
              </span>
            ))}
            {FAMILIAS.filter((f) => !familia || f.clave === familia).map((f) => (
              <Fila key={f.clave} nombre={f.nombre} color={COLOR_FAMILIA[f.clave]!} valores={[...anios].reverse().map((a) => enRango.filter((r) => r.familia === f.clave && r.anio === a).length)} maximo={maximo} />
            ))}
          </div>
          <p className="sutil" style={{ marginTop: 12 }}>
            Cada celda cuenta tus registros de esa familia en ese año; más intenso es más producción.
          </p>
        </div>
      )}

      {sinAnio.length ? (
        <section className="panel">
          <div className="seccion-titulo">
            <h2>Sin fecha</h2>
            <span className="sutil">{sinAnio.length}</span>
          </div>
          <ul className="lista-simple">
            {sinAnio.map((r) => {
              const campoFecha = tipoPorClave(r.tipo)?.campos.find((c) => c.tipo === "mes")?.clave;
              return (
                <li key={r.id}>
                  <span className="codigo">{r.codigo}</span>
                  <span className="crece recorte">{r.titulo}</span>
                  <Link href={`/registros?abrir=${r.id}${campoFecha ? `&campo=${campoFecha}` : ""}`} className="faltante">
                    Poner fecha
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Fila({ nombre, color, valores, maximo }: { nombre: string; color: string; valores: number[]; maximo: number }) {
  return (
    <>
      <span className="mapa-rotulo">
        <i className="punto-familia" style={{ background: color, marginRight: 8 }} />
        {nombre}
      </span>
      {valores.map((v, i) => (
        <span
          key={i}
          className="mapa-celda"
          title={`${v} ${v === 1 ? "registro" : "registros"}`}
          style={{
            background: v ? `color-mix(in srgb, ${color} ${Math.round(18 + (v / maximo) * 72)}%, white)` : "#F1F4F8",
            color: v / maximo > 0.5 ? "#FFFFFF" : "var(--tinta-2)",
          }}
        >
          {v || ""}
        </span>
      ))}
    </>
  );
}

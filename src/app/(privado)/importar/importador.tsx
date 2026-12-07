"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";

import { Aviso } from "@/components/ui";
import { DATOS, detectarColumnas, filasImportables, type Dato } from "@/features/excel/importacion";
import { leerArchivoDeTabla, letraColumna } from "@/features/excel/libro";
import { importarRegistros } from "@/features/registros/acciones";
import { TIPOS, tipoPorClave } from "@/features/registros/catalogo";

const LOTE = 200;
const FILAS_VISIBLES = 60;

const ETIQUETA_POR: Record<string, string> = {
  nombre: "por su encabezado",
  contenido: "por su contenido",
  elegida: "elegida por ti",
};

export function Importador() {
  const [archivo, setArchivo] = useState<string | null>(null);
  const [rejilla, setRejilla] = useState<string[][] | null>(null);
  const [elegidas, setElegidas] = useState<Record<number, Dato | null>>({});
  const [tipoDefecto, setTipoDefecto] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<number | null>(null);
  const [encima, setEncima] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);

  const deteccion = useMemo(() => (rejilla ? detectarColumnas(rejilla, elegidas) : null), [rejilla, elegidas]);
  const filas = useMemo(() => (rejilla && deteccion ? filasImportables(rejilla, deteccion, tipoDefecto || null) : []), [rejilla, deteccion, tipoDefecto]);
  const listas = filas.filter((f) => f.tipo);
  const sinTipo = filas.length - listas.length;
  const columnasVisibles = deteccion ? deteccion.columnas.length : 0;

  async function cargar(f: File | undefined) {
    if (!f) return;
    setError(null);
    setHecho(null);
    setElegidas({});
    if (f.size > 8 * 1024 * 1024) {
      setError("El archivo pasa de 8 MB. Guarda solo la hoja de tu producción y vuelve a intentarlo.");
      return;
    }
    try {
      const datos = await leerArchivoDeTabla(f.name, new Uint8Array(await f.arrayBuffer()));
      if (!datos.length) throw new Error("La hoja está vacía.");
      setRejilla(datos);
      setArchivo(f.name);
    } catch (e) {
      setRejilla(null);
      setError(e instanceof Error ? e.message : "No se pudo leer el archivo.");
    }
  }

  function importar() {
    setError(null);
    iniciar(async () => {
      let total = 0;
      for (let i = 0; i < listas.length; i += LOTE) {
        const lote = listas.slice(i, i + LOTE).map((f) => ({ tipo: f.tipo!, campos: f.campos }));
        const r = await importarRegistros({ filas: lote });
        if (!r.ok) {
          const primera = Object.entries(r.errores)[0];
          const m = primera?.[0].match(/^filas\.(\d+)\./);
          const filaHoja = m ? listas[i + Number(m[1])]?.fila : undefined;
          setError(`${total ? `Se importaron ${total}; ` : ""}${filaHoja ? `fila ${filaHoja}: ` : ""}${primera?.[1].join(" ") ?? r.mensaje}`);
          return;
        }
        total += r.datos.importados;
      }
      setHecho(total);
    });
  }

  if (hecho !== null) {
    return (
      <div className="panel vacio">
        <h3>Importaste {hecho} {hecho === 1 ? "registro" : "registros"}</h3>
        <p>Quedaron con estado según lo que trae la hoja. Completa lo que falte desde Registros.</p>
        <div className="fila" style={{ justifyContent: "center", marginTop: 16 }}>
          <button
            type="button"
            className="btn btn-secundario"
            onClick={() => {
              setHecho(null);
              setRejilla(null);
              setArchivo(null);
            }}
          >
            Importar otra hoja
          </button>
          <Link href="/registros?estado=pendiente" className="btn btn-primario">
            Ver registros
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pila">
      <div
        className="soltar"
        data-encima={encima}
        role="button"
        tabIndex={0}
        onClick={() => entrada.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && entrada.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setEncima(true);
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => {
          e.preventDefault();
          setEncima(false);
          void cargar(e.dataTransfer.files[0]);
        }}
      >
        <b>{archivo ? `📄 ${archivo}` : "Arrastra tu archivo aquí o haz clic para elegirlo"}</b>
        <p className="sutil" style={{ marginTop: 4 }}>
          {archivo ? "Haz clic para cambiar de archivo." : "Excel (.xlsx) o CSV. Se lee en tu navegador; solo se envía lo que importes."}
        </p>
        <input
          ref={entrada}
          type="file"
          accept=".xlsx,.csv,.tsv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          hidden
          onChange={(e) => {
            void cargar(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {error ? <Aviso tipo="error">{error}</Aviso> : null}

      {rejilla && deteccion ? (
        <>
          <div className="fila entre">
            <div>
              <h2 style={{ fontSize: 17 }}>Vista de la hoja</h2>
              <p className="sutil">
                {deteccion.filaEncabezados >= 0
                  ? `Encabezados en la fila ${deteccion.filaEncabezados + 1}.`
                  : "La hoja no tiene encabezados: las columnas se reconocieron por su contenido."}{" "}
                Cambia el dato de cualquier columna en la fila verde de arriba.
              </p>
            </div>
            <span className="sutil">
              {rejilla.length} filas · {columnasVisibles} columnas
            </span>
          </div>

          <div>
            <div className="hoja">
              <table>
                <thead>
                  <tr>
                    <th style={{ minWidth: 44 }} />
                    {deteccion.columnas.map((c) => (
                      <th key={c.indice}>{letraColumna(c.indice)}</th>
                    ))}
                  </tr>
                  <tr className="mapeo">
                    <th />
                    {deteccion.columnas.map((c) => (
                      <th key={c.indice}>
                        <select
                          aria-label={`Dato de la columna ${letraColumna(c.indice)}`}
                          className={c.dato ? "reconocido" : ""}
                          value={c.dato ?? ""}
                          title={c.por && ETIQUETA_POR[c.por] ? `Reconocida ${ETIQUETA_POR[c.por]}` : "No se importa"}
                          onChange={(e) => setElegidas((s) => ({ ...s, [c.indice]: (e.target.value || null) as Dato | null }))}
                        >
                          <option value="">— No importar —</option>
                          {DATOS.map((d) => (
                            <option key={d.clave} value={d.clave}>
                              {d.etiqueta}
                            </option>
                          ))}
                        </select>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rejilla.slice(0, FILAS_VISIBLES).map((fila, i) => (
                    <tr
                      key={i}
                      className={i === deteccion.filaEncabezados ? "fila-encabezado" : i < deteccion.filaEncabezados ? "fila-omitida" : undefined}
                    >
                      <th>{i + 1}</th>
                      {deteccion.columnas.map((c) => (
                        <td key={c.indice} className={c.dato && i > deteccion.filaEncabezados ? "col-reconocida" : undefined} title={fila[c.indice] ?? ""}>
                          {fila[c.indice] ?? ""}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pestanas-hoja">
              <span>{archivo?.replace(/\.[^.]+$/, "") ?? "Hoja"}</span>
            </div>
            {rejilla.length > FILAS_VISIBLES ? (
              <p className="sutil" style={{ marginTop: 6 }}>
                Se muestran las primeras {FILAS_VISIBLES} filas; se importan todas.
              </p>
            ) : null}
          </div>

          <div className="panel">
            <div className="fila entre" style={{ alignItems: "flex-start" }}>
              <div>
                <h2 style={{ fontSize: 17 }}>
                  {listas.length} {listas.length === 1 ? "fila lista" : "filas listas"} para importar
                </h2>
                <p className="sutil">
                  {sinTipo
                    ? `${sinTipo} sin tipo reconocido: elige un tipo por defecto o agrega una columna de tipo.`
                    : "Cada fila trae un tipo reconocido."}
                  {deteccion.columnas.some((c) => c.dato === "titulo") ? "" : " Falta una columna de título."}
                </p>
              </div>
              <div className="fila">
                <label className="sutil" htmlFor="tipo-defecto">
                  Tipo por defecto
                </label>
                <select id="tipo-defecto" className="entrada" style={{ width: "auto", minHeight: 38 }} value={tipoDefecto} onChange={(e) => setTipoDefecto(e.target.value)}>
                  <option value="">Ninguno</option>
                  {TIPOS.map((t) => (
                    <option key={t.clave} value={t.clave}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
                <button type="button" className="btn btn-primario" disabled={!listas.length || pendiente} onClick={importar}>
                  {pendiente ? "Importando…" : `Importar ${listas.length}`}
                </button>
              </div>
            </div>
            {filas.length ? (
              <div className="desplazable" style={{ marginTop: 14 }}>
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Fila</th>
                      <th>Título</th>
                      <th>Tipo</th>
                      <th>Avisos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.slice(0, 30).map((f) => {
                      const tp = f.tipo ? tipoPorClave(f.tipo) : undefined;
                      return (
                        <tr key={f.fila}>
                          <td className="mono">{f.fila}</td>
                          <td style={{ maxWidth: 380 }}>
                            <span className="recorte">{tp ? f.campos[tp.campoTitulo] : f.campos.titulo}</span>
                          </td>
                          <td>{tp?.nombre ?? <span style={{ color: "var(--ambar)" }}>Sin reconocer</span>}</td>
                          <td className="sutil">{f.avisos.join(" ") || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filas.length > 30 ? <p className="sutil">…y {filas.length - 30} filas más.</p> : null}
              </div>
            ) : null}
          </div>
        </>
      ) : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { AvisoFlotante, Renglon } from "@/components/tarjeta";
import { DATOS, detectarColumnas, filasImportables, listaParaImportar, type Dato } from "@/features/excel/importacion";
import { leerArchivoDeTabla, letraColumna } from "@/features/excel/libro";
import { importarRegistros } from "@/features/registros/acciones";
import { TIPOS, tipoPorClave } from "@/features/registros/catalogo";

import { CampoRegistro } from "../registros/formulario";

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
  const [completados, setCompletados] = useState<Record<number, Record<string, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [hecho, setHecho] = useState<number | null>(null);
  const [encima, setEncima] = useState(false);
  const [pendiente, iniciar] = useTransition();
  const entrada = useRef<HTMLInputElement>(null);

  const deteccion = useMemo(() => (rejilla ? detectarColumnas(rejilla, elegidas) : null), [rejilla, elegidas]);
  const filas = useMemo(() => (rejilla && deteccion ? filasImportables(rejilla, deteccion, tipoDefecto || null, completados) : []), [rejilla, deteccion, tipoDefecto, completados]);
  const listas = filas.filter(listaParaImportar);
  const porCompletar = filas.filter((f) => f.tipo && f.falta.length);
  const sinTipo = filas.filter((f) => !f.tipo).length;
  const conAvisos = filas.filter((f) => f.avisos.length);

  async function cargar(f: File | undefined) {
    if (!f) return;
    setError(null);
    setHecho(null);
    setElegidas({});
    setCompletados({});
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

  function reiniciar() {
    setHecho(null);
    setRejilla(null);
    setArchivo(null);
    setError(null);
  }

  const elegir = (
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
  );
  const avisoError = <AvisoFlotante mensaje={error ? { tipo: "error", texto: error } : null} cerrar={() => setError(null)} />;

  if (hecho !== null) {
    return (
      <div className="vacio importar-hecho">
        <span className="ficha-icono">
          <Icono nombre="listo" tamano={30} />
        </span>
        <h1>
          {hecho} {hecho === 1 ? "registro importado" : "registros importados"}
        </h1>
        <div className="fila">
          <Link href="/registros?estado=pendiente" className="btn btn-primario">
            Completar lo que falta
          </Link>
          <button type="button" className="btn btn-fantasma" onClick={reiniciar}>
            Importar otra hoja
          </button>
        </div>
      </div>
    );
  }

  if (!rejilla || !deteccion) {
    return (
      <>
        <div className="encabezado">
          <h1>Trae tu hoja de Excel</h1>
          <a href="/api/registros/plantilla" className="btn btn-fantasma" download>
            <Icono nombre="bajar" tamano={18} />
            Plantilla
          </a>
        </div>
        <button
          type="button"
          className="soltar-hoja"
          data-encima={encima}
          onClick={() => entrada.current?.click()}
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
          <span className="hoja-dibujo" aria-hidden="true">
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} />
            ))}
          </span>
          <b>Suelta aquí tu hoja, o elígela</b>
          <span>Excel o CSV, con las columnas en cualquier orden</span>
        </button>
        {elegir}
        {avisoError}
      </>
    );
  }

  return (
    <>
      <div className="encabezado">
        <div className="fila" style={{ minWidth: 0 }}>
          <span className="ficha-icono">
            <Icono nombre="excel" />
          </span>
          <h1 className="recorte">{archivo}</h1>
        </div>
        <button type="button" className="btn btn-fantasma" onClick={() => entrada.current?.click()}>
          Cambiar archivo
        </button>
      </div>
      {elegir}

      <div className="hoja" tabIndex={0} role="region" aria-label="Vista de la hoja">
        <table>
          <thead>
            <tr>
              <th aria-label="Fila" />
              {deteccion.columnas.map((c) => (
                <th key={c.indice}>
                  <select
                    aria-label={`Dato de la columna ${letraColumna(c.indice)}`}
                    className={c.dato ? "reconocido" : ""}
                    value={c.dato ?? ""}
                    title={c.por && ETIQUETA_POR[c.por] ? `Reconocida ${ETIQUETA_POR[c.por]}` : "No se importa"}
                    onChange={(e) => setElegidas((s) => ({ ...s, [c.indice]: (e.target.value || null) as Dato | null }))}
                  >
                    <option value="">No importar</option>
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
              <tr key={i} className={i === deteccion.filaEncabezados ? "fila-encabezado" : i < deteccion.filaEncabezados ? "fila-omitida" : undefined}>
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
      {rejilla.length > FILAS_VISIBLES ? (
        <p className="sutil" style={{ marginTop: 8 }}>
          Ves las primeras {FILAS_VISIBLES} filas. Se importan todas.
        </p>
      ) : null}

      <div className="importar-pie">
        <div>
          <b>
            {listas.length} {listas.length === 1 ? "fila lista" : "filas listas"}
          </b>
          {deteccion.columnas.some((c) => c.dato === "titulo") ? null : <p data-tono="falta">Elige cuál columna es el título</p>}
        </div>
        {sinTipo || tipoDefecto ? (
          <label>
            {sinTipo ? `${sinTipo} sin tipo. Tratarlas como` : "Las que no tienen tipo son"}
            <select className="entrada" value={tipoDefecto} onChange={(e) => setTipoDefecto(e.target.value)}>
              <option value="">No importarlas</option>
              {TIPOS.map((t) => (
                <option key={t.clave} value={t.clave}>
                  {t.nombre}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button type="button" className="btn btn-primario" disabled={!listas.length || pendiente} onClick={importar}>
          {pendiente ? "Importando…" : `Importar ${listas.length}`}
        </button>
      </div>

      {porCompletar.length ? (
        <section className="importar-falta" aria-labelledby="falta-importar">
          <h2 id="falta-importar">{porCompletar.length === 1 ? "A una fila le falta algo para guardarse" : `A ${porCompletar.length} filas les falta algo para guardarse`}</h2>
          <ul>
            {porCompletar.slice(0, 40).map((f) => {
              const tp = tipoPorClave(f.tipo!)!;
              return (
                <li key={f.fila} data-lista={listaParaImportar(f) || undefined}>
                  <div className="importar-falta-titulo">
                    <Icono nombre={tp.clave} />
                    <span className="recorte">{f.campos[tp.campoTitulo] || `Fila ${f.fila}`}</span>
                    <small>Fila {f.fila}</small>
                  </div>
                  <div className="formulario">
                    {f.falta.map((k) => (
                      <CampoRegistro
                        key={k}
                        campo={{ ...tp.campos.find((c) => c.clave === k)!, ancho: false }}
                        id={`imp-${f.fila}-${k}`}
                        valor={completados[f.fila]?.[k] ?? ""}
                        onCambio={(v) => setCompletados((s) => ({ ...s, [f.fila]: { ...s[f.fila], [k]: v } }))}
                        errores={undefined}
                        falta={!f.campos[k]}
                        autoFocus={false}
                      />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {filas.length ? (
        <details className="importar-detalle">
          <summary>{conAvisos.length ? `Revisar ${conAvisos.length} con avisos` : "Ver cómo quedan"}</summary>
          <div className="renglones">
            {(conAvisos.length ? conAvisos : filas).slice(0, 30).map((f) => {
              const tp = f.tipo ? tipoPorClave(f.tipo) : undefined;
              return (
                <Renglon
                  key={f.fila}
                  icono={f.tipo ?? "ayuda"}
                  titulo={(tp ? f.campos[tp.campoTitulo] : f.campos.titulo) || `Fila ${f.fila}`}
                  linea={f.avisos.join(" ") || tp?.nombre || "Sin tipo reconocido"}
                  tono={f.avisos.length ? "falta" : undefined}
                  derecha={<span className="sutil">Fila {f.fila}</span>}
                />
              );
            })}
          </div>
        </details>
      ) : null}
      {avisoError}
    </>
  );
}

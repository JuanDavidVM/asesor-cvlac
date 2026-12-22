"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { Icono } from "@/components/iconos";
import { useSincronizado } from "@/components/sincronia";
import { AvisoFlotante, EstadoCorto, Renglon, Selector, textoFaltantes, type Mensaje } from "@/components/tarjeta";
import type { EvidenciaVista } from "@/features/evidencias/vista";
import type { RecordatorioVista } from "@/features/recordatorios/vista";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { esperaSoporte, FAMILIAS, SOPORTE, tipoPorClave, type Estado } from "@/features/registros/catalogo";

import { Detalle } from "./detalle";
import { LineaDeTiempo } from "./linea";
import { Soportes } from "./soportes";
import { subirSoporte, type Avance } from "./subir";

type Vista = "lista" | "linea" | "soportes";
const VISTAS: { valor: Vista; nombre: string }[] = [
  { valor: "lista", nombre: "Lista" },
  { valor: "linea", nombre: "Línea de tiempo" },
  { valor: "soportes", nombre: "Soportes" },
];
const ESTADOS: { valor: Estado; nombre: string }[] = [
  { valor: "pendiente", nombre: "Por completar" },
  { valor: "preparado", nombre: "Listos para CvLAC" },
  { valor: "actualizar", nombre: "Por actualizar" },
  { valor: "reportado", nombre: "En CvLAC" },
];

const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export interface Inicial {
  vista?: string | undefined;
  estado?: string | undefined;
  familia?: string | undefined;
  abrir?: string | undefined;
  campo?: string | undefined;
  ver?: string | undefined;
  carpeta?: string | undefined;
  creado: boolean;
}

/** Registros, sus soportes y su línea de tiempo comparten datos: lo que cambia en una vista se ve en las otras. */
export function Espacio({
  registros: iniciales,
  evidencias: evidenciasIniciales,
  recordatorios: recordatoriosIniciales,
  error,
  inicial,
}: {
  registros: RegistroVista[];
  evidencias: EvidenciaVista[];
  recordatorios: RecordatorioVista[];
  error: string | null;
  inicial: Inicial;
}) {
  const [registros, setRegistros] = useSincronizado(iniciales);
  const [evidencias, setEvidencias] = useSincronizado(evidenciasIniciales);
  const [recordatorios, setRecordatorios] = useSincronizado(recordatoriosIniciales);
  const [vista, setVista] = useState<Vista>(VISTAS.find((v) => v.valor === inicial.vista)?.valor ?? "lista");
  const [estado, setEstado] = useState<Estado | null>(ESTADOS.find((e) => e.valor === inicial.estado)?.valor ?? null);
  const [familia, setFamilia] = useState(FAMILIAS.some((f) => f.clave === inicial.familia) ? inicial.familia! : "");
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState<{ id: string; campo: string | null } | null>(inicial.abrir ? { id: inicial.abrir, campo: inicial.campo ?? null } : null);
  const [mensaje, setMensaje] = useState<Mensaje | null>(
    error ? { tipo: "error", texto: error } : inicial.creado ? { tipo: "ok", texto: "Registro guardado." } : null,
  );

  const visibles = useMemo(() => {
    const n = normal(q.trim());
    const archivosDe = new Map<string, string>();
    if (n) for (const e of evidencias) archivosDe.set(e.registroId, `${archivosDe.get(e.registroId) ?? ""} ${e.nombre}`);
    return registros.filter(
      (r) =>
        (!estado || r.estado === estado) &&
        (!familia || r.familia === familia) &&
        (!n || normal(`${r.codigo} ${r.titulo} ${tipoPorClave(r.tipo)?.nombre ?? ""} ${r.anio ?? ""} ${archivosDe.get(r.id) ?? ""}`).includes(n)),
    );
  }, [registros, evidencias, q, estado, familia]);

  // La dirección refleja la vista, para poder compartirla o recargar sin perder el lugar.
  const direccion = (v: Vista, id: string | null) => {
    const p = new URLSearchParams();
    if (v !== "lista") p.set("vista", v);
    if (estado) p.set("estado", estado);
    if (familia) p.set("familia", familia);
    if (id) p.set("abrir", id);
    const s = p.toString();
    window.history.replaceState(null, "", s ? `/registros?${s}` : "/registros");
  };
  const montado = useRef(false);
  useEffect(() => {
    if (montado.current) direccion(vista, abierto?.id ?? null);
    montado.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista, estado, familia, abierto]);

  // Un enlace desde el buscador trae otra dirección: se va a ese lugar. Guardar algo
  // también vuelve a pedir la página, con la dirección que ya se ve: eso no toca nada.
  const pedido = JSON.stringify(inicial);
  const [atendido, setAtendido] = useState(pedido);
  if (pedido !== atendido) {
    setAtendido(pedido);
    const v = VISTAS.find((x) => x.valor === inicial.vista)?.valor ?? "lista";
    if (v !== vista) setVista(v);
    const e = ESTADOS.find((x) => x.valor === inicial.estado)?.valor ?? null;
    if (e !== estado) setEstado(e);
    const f = FAMILIAS.some((x) => x.clave === inicial.familia) ? inicial.familia! : "";
    if (f !== familia) setFamilia(f);
    if ((inicial.abrir ?? null) !== (abierto?.id ?? null) || inicial.campo) setAbierto(inicial.abrir ? { id: inicial.abrir, campo: inicial.campo ?? null } : null);
  }

  const reemplazar = (r: RegistroVista) => setRegistros((l) => l.map((x) => (x.id === r.id ? r : x)));

  /** Suma o resta un soporte y recalcula lo que depende de él. */
  function ajustarSoporte(id: string, delta: number) {
    setRegistros((l) =>
      l.map((r) => {
        if (r.id !== id) return r;
        const evidencias = Math.max(0, r.evidencias + delta);
        const otros = r.recomendados.filter((f) => f.clave !== SOPORTE);
        return { ...r, evidencias, recomendados: esperaSoporte({ tipo: r.tipo, evidencias }) ? [...otros, { clave: SOPORTE, etiqueta: "Soporte" }] : otros };
      }),
    );
  }

  const cerrarDeSoporte = (id: string) =>
    setRecordatorios((l) => l.map((x) => (x.registroId === id && x.motivo === "soporte" && !x.completadoEn ? { ...x, completadoEn: new Date().toISOString() } : x)));

  async function subir(archivos: FileList | File[] | null, registro: { id: string; clase: string }, avance?: Avance): Promise<EvidenciaVista[]> {
    const guardadas: EvidenciaVista[] = [];
    const fallos: string[] = [];
    for (const archivo of Array.from(archivos ?? [])) {
      const r = await subirSoporte(archivo, registro, (f) => avance?.(archivo.name, f));
      if (r.ok) {
        guardadas.push(r.evidencia);
        setEvidencias((l) => [r.evidencia, ...l]);
        ajustarSoporte(registro.id, 1);
        cerrarDeSoporte(registro.id);
      } else fallos.push(`${archivo.name}: ${r.mensaje}`);
    }
    if (fallos.length) setMensaje({ tipo: "error", texto: [guardadas.length ? guardadas.length === 1 ? "Se guardó 1 archivo." : `Se guardaron ${guardadas.length} archivos.` : "", ...fallos].filter(Boolean).join(" ") });
    else if (guardadas.length) setMensaje({ tipo: "ok", texto: guardadas.length === 1 ? "Soporte guardado." : `${guardadas.length} soportes guardados.` });
    return guardadas;
  }

  const actual = abierto ? registros.find((r) => r.id === abierto.id) : undefined;
  const filtros = (estado ? 1 : 0) + (familia ? 1 : 0);

  return (
    <>
      <div className="encabezado">
        <h1>Registros</h1>
        <Selector etiqueta="Vista" opciones={VISTAS} valor={vista} onCambio={setVista} />
      </div>

      {!registros.length && vista !== "soportes" ? (
        <div className="vacio">
          <span className="ficha-icono">
            <Icono nombre="registros" tamano={34} />
          </span>
          <h2>Aún no tienes registros</h2>
          <div className="fila">
            <Link href="/importar" className="btn btn-fantasma">
              Importar Excel
            </Link>
            <Link href="/registros/nuevo" className="btn btn-primario">
              Agregar el primero
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="herramientas">
            <label className="buscador">
              <Icono nombre="buscar" />
              <input type="search" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar registros" />
            </label>
            <Filtro registros={registros} estado={estado} familia={familia} setEstado={setEstado} setFamilia={setFamilia} cuantos={filtros} />
          </div>
          {filtros ? (
            <div className="fichas">
              {estado ? (
                <button type="button" className="ficha-filtro" onClick={() => setEstado(null)} aria-label={`Quitar filtro ${ESTADOS.find((e) => e.valor === estado)?.nombre}`}>
                  {ESTADOS.find((e) => e.valor === estado)?.nombre}
                  <Icono nombre="cerrar" tamano={15} />
                </button>
              ) : null}
              {familia ? (
                <button type="button" className="ficha-filtro" onClick={() => setFamilia("")} aria-label={`Quitar filtro ${FAMILIAS.find((f) => f.clave === familia)?.nombre}`}>
                  {FAMILIAS.find((f) => f.clave === familia)?.nombre}
                  <Icono nombre="cerrar" tamano={15} />
                </button>
              ) : null}
            </div>
          ) : null}

          {vista === "soportes" ? (
            <Soportes
              registros={visibles}
              todos={registros}
              evidencias={evidencias}
              verInicial={inicial.ver ?? null}
              carpetaInicial={inicial.carpeta ?? null}
              subir={subir}
              onMensaje={setMensaje}
              onAbrir={(id) => setAbierto({ id, campo: null })}
              onVinculada={(nueva, anterior) => {
                setEvidencias((l) => l.map((e) => (e.id === nueva.id ? nueva : e)));
                ajustarSoporte(anterior, -1);
                ajustarSoporte(nueva.registroId, 1);
                cerrarDeSoporte(nueva.registroId);
              }}
              onEliminada={(e) => {
                setEvidencias((l) => l.filter((x) => x.id !== e.id));
                ajustarSoporte(e.registroId, -1);
              }}
            />
          ) : visibles.length ? (
            vista === "linea" ? (
              <LineaDeTiempo registros={visibles} onAbrir={(id, campo) => setAbierto({ id, campo })} />
            ) : (
              <ul className="renglones">
                {visibles.map((r) => (
                  <li key={r.id}>
                    <FilaRegistro registro={r} onAbrir={() => setAbierto({ id: r.id, campo: null })} />
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="vacio">
              <h2>Nada coincide</h2>
              <button
                type="button"
                className="btn btn-fantasma"
                onClick={() => {
                  setQ("");
                  setEstado(null);
                  setFamilia("");
                }}
              >
                Quitar búsqueda y filtros
              </button>
            </div>
          )}
        </>
      )}

      {actual && abierto ? (
        <Detalle
          key={actual.id}
          registro={actual}
          enfocar={abierto.campo}
          evidencias={evidencias.filter((e) => e.registroId === actual.id)}
          recordatorios={recordatorios.filter((x) => x.registroId === actual.id)}
          cerrar={() => setAbierto(null)}
          subir={(archivos, avance) => subir(archivos, actual, avance)}
          registros={registros}
          onRegistro={(r, texto) => {
            reemplazar(r);
            setMensaje({ tipo: "ok", texto });
          }}
          onEliminado={() => {
            setAbierto(null);
            setRegistros((l) => l.filter((x) => x.id !== actual.id && x.padreId !== actual.id));
            setEvidencias((l) => l.filter((e) => e.registroId !== actual.id));
            setMensaje({ tipo: "ok", texto: "Registro eliminado." });
          }}
          onRecordatorio={(x, texto) => {
            setRecordatorios((l) => (l.some((y) => y.id === x.id) ? l.map((y) => (y.id === x.id ? x : y)) : [x, ...l]));
            setMensaje({ tipo: "ok", texto });
          }}
          onRecordatorioEliminado={(id) => {
            setRecordatorios((l) => l.filter((x) => x.id !== id));
            setMensaje({ tipo: "ok", texto: "Recordatorio eliminado." });
          }}
          onError={(texto) => setMensaje({ tipo: "error", texto })}
        />
      ) : null}
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </>
  );
}

export function FilaRegistro({ registro: r, onAbrir }: { registro: RegistroVista; onAbrir: () => void }) {
  const falta = r.estado === "pendiente" && r.faltantes.length > 0;
  return (
    <Renglon
      icono={r.tipo}
      titulo={r.titulo}
      linea={falta ? textoFaltantes(r.faltantes) : [tipoPorClave(r.tipo)?.nombre, r.anio].filter(Boolean).join(", ")}
      tono={falta ? "falta" : undefined}
      derecha={falta ? null : <EstadoCorto estado={r.estado} />}
      onClick={onAbrir}
    />
  );
}

function Filtro({
  registros,
  estado,
  familia,
  setEstado,
  setFamilia,
  cuantos,
}: {
  registros: RegistroVista[];
  estado: Estado | null;
  familia: string;
  setEstado: (e: Estado | null) => void;
  setFamilia: (f: string) => void;
  cuantos: number;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => !caja.current?.contains(e.target as Node) && setAbierto(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("mousedown", fuera);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("mousedown", fuera);
      window.removeEventListener("keydown", tecla);
    };
  }, [abierto]);
  return (
    <div className="filtro" ref={caja}>
      <button type="button" className="btn btn-fantasma" aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        <Icono nombre="filtrar" />
        Filtrar{cuantos ? ` (${cuantos})` : ""}
      </button>
      {abierto ? (
        <div className="filtro-panel">
          <fieldset>
            <legend>Estado</legend>
            {ESTADOS.map((e) => (
              <button key={e.valor} type="button" className="opcion-filtro" aria-pressed={estado === e.valor} onClick={() => setEstado(estado === e.valor ? null : e.valor)}>
                {e.nombre}
                <small>{registros.filter((r) => r.estado === e.valor).length}</small>
              </button>
            ))}
          </fieldset>
          <fieldset>
            <legend>Familia</legend>
            {FAMILIAS.map((f) => (
              <button key={f.clave} type="button" className="opcion-filtro" aria-pressed={familia === f.clave} onClick={() => setFamilia(familia === f.clave ? "" : f.clave)}>
                <Icono nombre={f.clave} />
                {f.nombre}
                <small>{registros.filter((r) => r.familia === f.clave).length}</small>
              </button>
            ))}
          </fieldset>
        </div>
      ) : null}
    </div>
  );
}

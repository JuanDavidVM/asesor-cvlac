"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Icono } from "@/components/iconos";
import { Lamina } from "@/components/lamina";
import { useSincronizado } from "@/components/sincronia";
import { AvisoFlotante, type Mensaje } from "@/components/tarjeta";
import { Campo, mesCorto } from "@/components/ui";
import { cerrarSesion } from "@/features/auth/acciones";
import { actualizarPerfil } from "@/features/perfil/acciones";
import { DatosDeGrupo } from "@/components/grupo";
import { MiGrupo } from "@/components/mi-grupo";
import { compartirAvance } from "@/features/seguimiento/acciones";
import { useInvestigacion } from "@/components/investigacion";
import { Fortalecer } from "@/components/fortalecer";
import { ENLACES, TIPOS_ENLACE, type TipoEnlace } from "@/features/perfil/enlaces";
import { MAXIMO_APORTES, MAXIMO_AREA_INVESTIGACION, MAXIMO_GRUPO, MAXIMO_INSTITUCION, MAXIMO_NOMBRE_CITACIONES, MAXIMO_RESUMEN, MAXIMO_TITULO_PROFESIONAL } from "@/features/perfil/limites";
import type { RegistroVista } from "@/features/registros/casos-de-uso";
import { enLista, tipoPorClave } from "@/features/registros/catalogo";

interface Datos {
  nombre: string;
  correo: string;
  tituloProfesional: string;
  areaInvestigacion: string;
  institucion: string;
  /** Clave de un grupo de Unicamacho, o el nombre de otro. */
  grupo: string;
  /** Si comparte su avance con quien administra. */
  comparte: boolean;
  resumen: string;
  nombreCitaciones: string;
  /** Una por línea, en orden de relevancia. */
  areasConocimiento: string;
  aportes: string;
  enlaces: Partial<Record<TipoEnlace, string>>;
}

function iniciales(nombre: string): string {
  const p = nombre.trim().split(/\s+/);
  return `${p[0]?.[0] ?? ""}${p.length > 1 ? (p.at(-1)?.[0] ?? "") : ""}`.toUpperCase();
}

/** Lo que CvLAC reúne en «Datos generales», más lo que hiciste como evaluador. */
const APARTADOS = ["formacion_academica", "formacion_complementaria", "experiencia", "linea_investigacion", "idioma", "reconocimiento", "jurado_trabajo_grado"];
const mesDe = (v: string | undefined) => (v && /^\d{4}-\d{2}/.test(v) ? mesCorto(v.slice(0, 7)) : (v ?? ""));

export function Perfil({ perfil, registros, hoy, elegirGrupo = false }: { perfil: Datos; registros: RegistroVista[]; hoy: string; elegirGrupo?: boolean }) {
  const router = useRouter();
  const [guardado, setGuardado] = useSincronizado(perfil);
  const [editando, setEditando] = useState<"todo" | "redes" | null>(null);
  const [viendoGrupo, setViendoGrupo] = useState(elegirGrupo);
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [saliendo, iniciar] = useTransition();
  const datos = [guardado.tituloProfesional, guardado.areaInvestigacion, guardado.institucion, guardado.resumen, guardado.nombreCitaciones, guardado.enlaces.orcid];
  const enlaces = TIPOS_ENLACE.filter((t) => guardado.enlaces[t]);
  const areas = enLista(guardado.areasConocimiento);
  const apartados = APARTADOS.map((k) => ({ tipo: tipoPorClave(k)!, de: registros.filter((x) => x.tipo === k) }));
  // El avance cuenta los seis datos de la ficha y los cinco apartados que casi todo CvLAC tiene.
  const basicos = apartados.slice(0, 5);
  const hechos = datos.filter(Boolean).length + basicos.filter((x) => x.de.length).length;
  const avance = Math.round((hechos / (datos.length + basicos.length)) * 100);
  const recorrido = registros
    .filter((x) => x.tipo === "formacion_academica" || x.tipo === "experiencia")
    .sort((x, y) => (y.campos.fechaInicio ?? "").localeCompare(x.campos.fechaInicio ?? ""));
  const productos = registros.filter((x) => x.familia !== "per");

  return (
    <div className="perfil">
      <section className="perfil-portada" aria-label="Tu ficha">
        <span className="perfil-letras" aria-hidden="true">
          {iniciales(guardado.nombre)}
        </span>
        <div className="perfil-nombre">
          <h1>{guardado.nombre}</h1>
          <p>{guardado.tituloProfesional || "Agrega tu título profesional"}</p>
          <ul>
            {guardado.institucion ? (
              <li>
                <Icono nombre="emp" tamano={17} />
                {guardado.institucion}
              </li>
            ) : null}
            {guardado.areaInvestigacion ? (
              <li>
                <Icono nombre="linea" tamano={17} />
                {guardado.areaInvestigacion}
              </li>
            ) : null}
            <li>
              <Icono nombre="correo" tamano={17} />
              {guardado.correo}
            </li>
          </ul>
        </div>
        <button type="button" className="btn perfil-editar" onClick={() => setEditando("todo")}>
          <Icono nombre="editar" tamano={17} />
          Editar
        </button>
        <div className="perfil-avance">
          <div>
            <b>{avance} %</b>
            <span>{avance === 100 ? "Tu perfil está completo" : "de tu perfil para CvLAC"}</span>
          </div>
          <i aria-hidden="true">
            <u style={{ transform: `scaleX(${avance / 100})` }} />
          </i>
        </div>
      </section>

      <div className="perfil-cuerpo">
        <div className="perfil-principal">
          <section aria-labelledby="resumen">
            <h2 id="resumen">Resumen</h2>
            {guardado.resumen ? (
              <p className="perfil-resumen">{guardado.resumen}</p>
            ) : (
              <button type="button" className="perfil-falta" onClick={() => setEditando("todo")}>
                Escribe en dos o tres frases qué investigas
              </button>
            )}
          </section>
          {areas.length || guardado.nombreCitaciones ? (
            <section aria-labelledby="areas">
              <h2 id="areas">Cómo apareces</h2>
              {guardado.nombreCitaciones ? <p>En citaciones: {guardado.nombreCitaciones}</p> : null}
              {areas.length ? (
                <ol className="perfil-areas">
                  {areas.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ol>
              ) : null}
            </section>
          ) : null}
          {guardado.aportes ? (
            <section aria-labelledby="aportes">
              <h2 id="aportes">Aportes y contribuciones</h2>
              <p className="perfil-resumen">{guardado.aportes}</p>
            </section>
          ) : null}
          <section aria-labelledby="recorrido">
            <div className="bloque-cabeza">
              <h2 id="recorrido">Formación y experiencia</h2>
              <Link href="/registros/nuevo?tipo=formacion_academica" className="btn btn-fantasma btn-sm">
                <Icono nombre="mas" tamano={16} />
                Agregar
              </Link>
            </div>
            {recorrido.length ? (
              <ol className="perfil-recorrido">
                {recorrido.map((x) => {
                  const fin = x.campos.fechaGraduacion || x.campos.fechaFin;
                  return (
                    <li key={x.id} data-listo={x.estado === "reportado" || undefined}>
                      <Link href={`/registros?abrir=${x.id}`}>
                        <span className="perfil-punto">
                          <Icono nombre={x.tipo} tamano={18} />
                        </span>
                        <span>
                          <b>{x.titulo}</b>
                          <span>{x.tipo === "experiencia" ? x.campos.informacionAdicional?.split("\n")[0] || "Agrega tu cargo" : x.campos.institucion}</span>
                        </span>
                        <time>
                          {mesDe(x.campos.fechaInicio) || "Sin fecha"}
                          {x.campos.fechaInicio ? ` a ${fin ? mesDe(fin) : "hoy"}` : ""}
                        </time>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="sutil">Aquí se arma tu recorrido con lo que registres.</p>
            )}
          </section>
          {registros.length ? <Fortalecer registros={registros} hoy={hoy} /> : null}
        </div>
        <aside className="perfil-lado">
          <section className="perfil-tarjeta" aria-labelledby="generales">
            <h2 id="generales">Datos generales en CvLAC</h2>
            <ul>
              {apartados.map(({ tipo, de }) => (
                <li key={tipo.clave}>
                  <Link href={de.length === 1 ? `/registros?abrir=${de[0]!.id}` : de.length ? "/registros?familia=per" : `/registros/nuevo?tipo=${tipo.clave}`}>
                    <Icono nombre={tipo.clave} tamano={19} />
                    <span>{tipo.nombre}</span>
                    {de.length ? <b>{de.length}</b> : <em>Agregar</em>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <MiGrupo clave={guardado.grupo} registros={registros} abrir={() => setViendoGrupo(true)}>
            <Compartir
              comparte={guardado.comparte}
              onCambio={(comparte) => {
                setGuardado((v) => ({ ...v, comparte }));
                setMensaje({ tipo: "ok", texto: comparte ? "Ahora compartes tu avance." : "Ya no compartes tu avance." });
              }}
              onError={(texto) => setMensaje({ tipo: "error", texto })}
            />
          </MiGrupo>
          <section className="perfil-tarjeta" aria-labelledby="redes">
            <div className="bloque-cabeza">
              <h2 id="redes">Identificadores y redes</h2>
              {enlaces.length ? (
                <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setEditando("redes")}>
                  Editar
                </button>
              ) : null}
            </div>
            <ul>
              {enlaces.map((t) => (
                <li key={t}>
                  <a href={guardado.enlaces[t]} target="_blank" rel="noopener noreferrer">
                    <Icono nombre={ENLACES[t].grupo === "identificador" ? "llave" : "red"} tamano={19} />
                    <span>{ENLACES[t].etiqueta}</span>
                    <Icono nombre="abrir" tamano={15} />
                  </a>
                </li>
              ))}
              {(["orcid", "google_scholar"] as const)
                .filter((t) => !guardado.enlaces[t])
                .map((t) => (
                  <li key={t}>
                    <button type="button" onClick={() => setEditando("redes")}>
                      <Icono nombre={ENLACES[t].grupo === "identificador" ? "llave" : "red"} tamano={19} />
                      <span>{ENLACES[t].etiqueta}</span>
                      <em>Agregar</em>
                    </button>
                  </li>
                ))}
            </ul>
          </section>
          <section className="perfil-tarjeta" aria-labelledby="produccion">
            <h2 id="produccion">Tu producción</h2>
            <p className="perfil-cifra">
              <b>{productos.length}</b> {productos.length === 1 ? "producto" : "productos"}, <b>{productos.filter((x) => x.estado === "reportado").length}</b> en CvLAC
            </p>
            <a href="/api/registros/exportar" download className="btn btn-secundario btn-sm">
              <Icono nombre="bajar" tamano={16} />
              Exportar a Excel
            </a>
          </section>
          <Link href="/cuenta" className="btn btn-fantasma">
            <Icono nombre="persona" tamano={18} />
            Mi cuenta y mis datos
          </Link>
          <button
            type="button"
            className="btn btn-fantasma"
            disabled={saliendo}
            onClick={() =>
              iniciar(async () => {
                await cerrarSesion();
                router.replace("/acceso?aviso=salida");
                router.refresh();
              })
            }
          >
            <Icono nombre="salir" tamano={18} />
            Cerrar sesión
          </button>
        </aside>
      </div>
      {editando ? (
        <Editar
          datos={guardado}
          seccion={editando}
          cerrar={() => setEditando(null)}
          alGuardar={(v) => {
            setGuardado(v);
            setEditando(null);
            setMensaje({ tipo: "ok", texto: "Perfil guardado." });
            router.refresh();
          }}
        />
      ) : null}
      {viendoGrupo ? (
        <ElegirGrupo
          actual={guardado.grupo}
          cerrar={() => {
            setViendoGrupo(false);
            window.history.replaceState(null, "", "/perfil");
          }}
          alGuardar={(grupo) => {
            setGuardado((v) => ({ ...v, grupo, comparte: Boolean(grupo) && v.comparte }));
            setViendoGrupo(false);
            setMensaje({ tipo: "ok", texto: grupo ? "Grupo guardado." : "Grupo quitado." });
            router.refresh();
          }}
        />
      ) : null}
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </div>
  );
}

/** El permiso para que quien administra vea qué falta. Apagado hasta que la persona lo active. */
function Compartir({ comparte, onCambio, onError }: { comparte: boolean; onCambio: (v: boolean) => void; onError: (texto: string) => void }) {
  const [pendiente, iniciar] = useTransition();
  return (
    <label className="perfil-compartir">
      <input
        type="checkbox"
        role="switch"
        checked={comparte}
        disabled={pendiente}
        onChange={(e) => {
          const v = e.target.checked;
          iniciar(async () => {
            const r = await compartirAvance({ comparte: v });
            if (r.ok) onCambio(v);
            else onError(r.mensaje);
          });
        }}
      />
      <span>
        <b>Compartir mi avance</b>
        <span>Quien administra verá tu nombre, tu grupo, los títulos y tipos de tus registros, qué dato les falta y qué te falta para el siguiente reconocimiento de MinCiencias. No verá tus archivos ni lo que escribiste.</span>
      </span>
    </label>
  );
}

function ElegirGrupo({ actual, cerrar, alGuardar }: { actual: string; cerrar: () => void; alGuardar: (grupo: string) => void }) {
  const { grupos, grupo: grupoPorClave } = useInvestigacion();
  const [viendo, setViendo] = useState<string | null>(grupoPorClave(actual)?.clave ?? null);
  const [otro, setOtro] = useState(actual && !grupoPorClave(actual) ? actual : "");
  const [error, setError] = useState<string | null>(null);
  const [pendiente, iniciar] = useTransition();
  const g = viendo ? grupoPorClave(viendo) : undefined;
  const guardar = (grupo: string) =>
    iniciar(async () => {
      const r = await actualizarPerfil({ grupo });
      if (r.ok) return alGuardar(r.datos.perfil.grupo ?? "");
      setError(Object.values(r.errores).flat()[0] ?? r.mensaje);
    });

  return (
    <Lamina titulo={g ? g.nombre : "Elige tu grupo"} cerrar={cerrar}>
      {g ? (
        <div className="pila">
          <button type="button" className="btn btn-fantasma btn-sm perfil-todos" onClick={() => setViendo(null)}>
            <Icono nombre="volver" tamano={17} />
            Todos los grupos
          </button>
          {g.completo ? <p className="sutil">{g.completo}</p> : null}
          <DatosDeGrupo grupo={g} />
          <div className="paso-pie">
            <button type="button" className={`btn ${actual === g.clave ? "btn-secundario" : "btn-primario"}`} disabled={pendiente} onClick={() => guardar(actual === g.clave ? "" : g.clave)}>
              {pendiente ? "Guardando…" : actual === g.clave ? "Ya no es mi grupo" : "Este es mi grupo"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <ul className="perfil-grupos">
            {grupos.map((x) => (
              <li key={x.clave}>
                <button type="button" onClick={() => setViendo(x.clave)} aria-current={x.clave === actual || undefined}>
                  <span aria-hidden="true">{x.categoria ?? "N"}</span>
                  <span>
                    <b>{x.nombre}</b>
                    <span>{x.completo ?? x.disciplina}</span>
                  </span>
                  <Icono nombre={x.clave === actual ? "listo" : "seguir"} tamano={18} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="pila"
            onSubmit={(e) => {
              e.preventDefault();
              guardar(otro.trim());
            }}
          >
            <Campo etiqueta="¿Es de otra institución?" name="otroGrupo" value={otro} onChange={(e) => setOtro(e.target.value)} maxLength={MAXIMO_GRUPO} placeholder="Nombre del grupo" />
            <div className="paso-pie">
              <button type="submit" className="btn btn-secundario" disabled={pendiente || otro.trim() === (grupoPorClave(actual) ? "" : actual)}>
                {pendiente ? "Guardando…" : "Guardar"}
              </button>
            </div>
          </form>
        </>
      )}
      {error ? <p className="error-campo" role="alert">{error}</p> : null}
    </Lamina>
  );
}

function Editar({ datos, seccion, cerrar, alGuardar }: { datos: Datos; seccion: "todo" | "redes"; cerrar: () => void; alGuardar: (v: Datos) => void }) {
  const [v, setV] = useState(datos);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [mensaje, setMensaje] = useState<Mensaje | null>(null);
  const [pendiente, iniciar] = useTransition();
  const cambio = (k: Exclude<keyof Datos, "enlaces" | "comparte">) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((s) => ({ ...s, [k]: e.target.value }));
  const cambiado = JSON.stringify(v) !== JSON.stringify(datos);

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    iniciar(async () => {
      const { nombre: _n, correo: _c, grupo: _g, comparte: _s, areasConocimiento, enlaces, ...resto } = v;
      const r = await actualizarPerfil({
        ...resto,
        areasConocimiento: enLista(areasConocimiento),
        // Los vacíos se envían para que el servidor los quite.
        enlaces: Object.fromEntries(TIPOS_ENLACE.map((t) => [t, enlaces[t] ?? ""])),
      });
      if (r.ok) {
        const p = r.datos.perfil;
        return alGuardar({ ...v, areasConocimiento: p.areasConocimiento.join("\n"), enlaces: p.enlaces });
      }
      setErrores(r.errores);
      if (!Object.keys(r.errores).length) setMensaje({ tipo: "error", texto: r.mensaje });
    });
  }

  return (
    <Lamina titulo={seccion === "redes" ? "Identificadores y redes" : "Editar perfil"} cerrar={cerrar} sinGuardar={cambiado && "Tienes cambios sin guardar."}>
      <form className="pila" onSubmit={guardar} noValidate>
        {seccion === "redes" ? null : (<>
        <Campo etiqueta="Título profesional" name="tituloProfesional" value={v.tituloProfesional} onChange={cambio("tituloProfesional")} maxLength={MAXIMO_TITULO_PROFESIONAL} placeholder="Magíster en Ingeniería" errores={errores.tituloProfesional} />
        <Campo etiqueta="Área de investigación" name="areaInvestigacion" value={v.areaInvestigacion} onChange={cambio("areaInvestigacion")} maxLength={MAXIMO_AREA_INVESTIGACION} errores={errores.areaInvestigacion} />
        <Campo etiqueta="Institución" name="institucion" value={v.institucion} onChange={cambio("institucion")} maxLength={MAXIMO_INSTITUCION} errores={errores.institucion} />
        <div className="campo">
          <label htmlFor="campo-resumen">Resumen</label>
          <textarea id="campo-resumen" className="entrada" value={v.resumen} onChange={cambio("resumen")} maxLength={MAXIMO_RESUMEN} rows={7} aria-invalid={errores.resumen ? true : undefined} />
          {v.resumen.length > MAXIMO_RESUMEN * 0.8 ? (
            <span className="ayuda">
              {v.resumen.length} de {MAXIMO_RESUMEN}
            </span>
          ) : null}
          {errores.resumen ? <span className="error-campo">{errores.resumen.join(" ")}</span> : null}
        </div>
        <details className="mas-datos" open={["nombreCitaciones", "areasConocimiento", "aportes"].some((k) => errores[k]) || undefined}>
          <summary>
            <Icono nombre="mas" tamano={18} />
            Más datos para CvLAC
          </summary>
          <div className="pila" style={{ paddingTop: 12 }}>
            <Campo etiqueta="Nombre en citaciones" name="nombreCitaciones" value={v.nombreCitaciones} onChange={cambio("nombreCitaciones")} maxLength={MAXIMO_NOMBRE_CITACIONES} placeholder="Apellido, N." errores={errores.nombreCitaciones} />
            <Largo etiqueta="Áreas de conocimiento" ayuda="Una por línea, de la más a la menos importante." clave="areasConocimiento" valor={v.areasConocimiento} onChange={cambio("areasConocimiento")} errores={errores.areasConocimiento} maximo={2100} />
            <Largo etiqueta="Aportes y contribuciones" clave="aportes" valor={v.aportes} onChange={cambio("aportes")} errores={errores.aportes} maximo={MAXIMO_APORTES} />
          </div>
        </details>
        </>)}
        <details className="mas-datos" open={seccion === "redes" || Object.keys(errores).some((k) => k.startsWith("enlaces")) || !v.enlaces.orcid || undefined}>
          <summary>
            <Icono nombre="mas" tamano={18} />
            Identificadores y redes
          </summary>
          <div className="formulario">
            {[...TIPOS_ENLACE]
              .sort((a, b) => Number(b === "orcid") - Number(a === "orcid"))
              .map((t) => (
                <Campo
                  key={t}
                  id={`enlace-${t}`}
                  etiqueta={ENLACES[t].etiqueta}
                  name={`enlaces.${t}`}
                  value={v.enlaces[t] ?? ""}
                  onChange={(e) => setV((s) => ({ ...s, enlaces: { ...s.enlaces, [t]: e.target.value } }))}
                  placeholder={t === "orcid" ? "0000-0002-1825-0097" : "https://"}
                  errores={errores[`enlaces.${t}`]}
                />
              ))}
          </div>
        </details>
        <div className="paso-pie">
          <button type="submit" className="btn btn-primario" disabled={pendiente || !cambiado}>
            {pendiente ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </form>
      <AvisoFlotante mensaje={mensaje} cerrar={() => setMensaje(null)} />
    </Lamina>
  );
}

function Largo({ etiqueta, ayuda, clave, valor, onChange, errores, maximo }: { etiqueta: string; ayuda?: string; clave: string; valor: string; onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; errores: string[] | undefined; maximo: number }) {
  return (
    <div className="campo">
      <label htmlFor={`campo-${clave}`}>{etiqueta}</label>
      <textarea id={`campo-${clave}`} className="entrada" value={valor} onChange={onChange} maxLength={maximo} rows={4} aria-invalid={errores?.length ? true : undefined} />
      {ayuda ? <span className="ayuda">{ayuda}</span> : null}
      {errores?.length ? <span className="error-campo">{errores.join(" ")}</span> : null}
    </div>
  );
}

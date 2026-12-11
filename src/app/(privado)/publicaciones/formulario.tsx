"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { Aviso, CajaCampo, PildoraEstado } from "@/components/ui";
import { actualizarPublicacion, crearPublicacion } from "@/features/publicaciones/acciones";
import { REGLAS, evaluarChecklist } from "@/features/publicaciones/checklist";
import { NOMBRES_TIPO, TIPOS_PUBLICACION, type TipoPublicacion } from "@/features/publicaciones/tipos";

import { EXIGIDO_AL_GUARDAR, aEntrada, aEvaluable, camposDe, type CampoFormulario, type Valores } from "./campos";

interface Props {
  /** Sin `id`, crea; con `id`, reemplaza la publicación completa. */
  id?: string;
  tipoInicial?: TipoPublicacion;
  valoresIniciales?: Valores;
  reportada?: boolean;
  /** Palabras ya usadas en otras publicaciones, para sugerirlas. */
  palabrasSugeridas: string[];
}

export function FormularioPublicacion({ id, tipoInicial, valoresIniciales = {}, reportada = false, palabrasSugeridas }: Props) {
  const router = useRouter();
  const [tipo, setTipo] = useState<TipoPublicacion | null>(tipoInicial ?? null);
  const [valores, setValores] = useState<Valores>(valoresIniciales);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();

  const checklist = useMemo(() => (tipo ? evaluarChecklist(aEvaluable(tipo, valores)) : null), [tipo, valores]);

  const poner = (clave: string, valor: string | string[]) => setValores((v) => ({ ...v, [clave]: valor }));

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!tipo) return;
    setAviso(null);
    iniciar(async () => {
      const entrada = aEntrada(tipo, valores);
      const r = id ? await actualizarPublicacion(id, entrada) : await crearPublicacion(entrada);
      if (r.ok) {
        router.push(`/publicaciones?guardada=${r.datos.publicacion.id}`);
        router.refresh();
        return;
      }
      setErrores(r.errores);
      setAviso(Object.keys(r.errores).length ? "Revisa los campos marcados." : r.mensaje);
      enfocarPrimerError();
    });
  }

  if (!tipo) {
    return (
      <section className="panel" aria-labelledby="f-tipo">
        <h2 id="f-tipo" style={{ fontSize: 16, marginBottom: 12 }}>
          ¿Qué vas a registrar?
        </h2>
        <div className="tipos">
          {TIPOS_PUBLICACION.map((t) => (
            <button key={t} type="button" className="tipo-boton" onClick={() => setTipo(t)}>
              <b>{NOMBRES_TIPO[t]}</b>
              <small>{resumenTipo(t)}</small>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const exigidosCvlac = new Set<string>(REGLAS[tipo].obligatorios);
  const exigidoGuardar = new Set(["titulo", "anio", EXIGIDO_AL_GUARDAR[tipo]].filter(Boolean) as string[]);

  return (
    <form onSubmit={guardar} noValidate className="inicio-rejilla">
      <div className="panel pila">
        <div className="fila entre">
          <div>
            <span className="sutil">Tipo</span>
            <div>
              <b>{NOMBRES_TIPO[tipo]}</b>
            </div>
          </div>
          {!id ? (
            <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setTipo(null)}>
              Cambiar tipo
            </button>
          ) : null}
        </div>
        {reportada ? (
          <Aviso tipo="info">
            Esta publicación ya está marcada como reportada. Si cambias algo, corrígelo también en CvLAC.
          </Aviso>
        ) : null}
        {aviso ? <Aviso tipo="error">{aviso}</Aviso> : null}
        <div className="rejilla-2">
          {camposDe(tipo).map((campo) => (
            <ControlCampo
              key={campo.clave}
              campo={campo}
              valor={valores[campo.clave]}
              poner={poner}
              errores={errores[campo.clave]}
              required={exigidoGuardar.has(campo.clave)}
              exigidoCvlac={exigidosCvlac.has(campo.clave)}
              sugerencias={campo.clave === "palabrasClave" ? palabrasSugeridas : undefined}
            />
          ))}
        </div>
        <div className="fila">
          <button className="btn btn-primario" type="submit" disabled={guardando}>
            {guardando ? "Guardando…" : id ? "Guardar cambios" : "Guardar publicación"}
          </button>
          <Link className="btn btn-secundario" href="/publicaciones">
            Cancelar
          </Link>
        </div>
        <p className="sutil">
          <span className="req" aria-hidden="true">*</span> Necesario para guardar. Lo demás puedes completarlo después.
        </p>
      </div>

      {checklist ? (
        <aside className="panel formulario-checklist" aria-labelledby="f-checklist" aria-live="polite">
          <div className="seccion-titulo">
            <h2 id="f-checklist">Para cargar en CvLAC</h2>
            <PildoraEstado estado={reportada ? "reportado" : checklist.estado} />
          </div>
          {checklist.faltantes.length === 0 ? (
            <p className="muted">Tiene todo lo que pide CvLAC.</p>
          ) : (
            <ul className="checklist">
              {checklist.faltantes.map((f) => (
                <li key={f.campo}>
                  <span className={`check ${f.obligatorio ? "check-no" : ""}`} aria-hidden="true">
                    {f.obligatorio ? "!" : "·"}
                  </span>
                  <span>
                    {f.etiqueta}
                    <span className="sutil">{f.obligatorio ? " · obligatorio en CvLAC" : " · recomendado"}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      ) : null}
    </form>
  );
}

/** Lleva a la persona al primer campo con error: el aviso general queda arriba. */
export function enfocarPrimerError() {
  requestAnimationFrame(() => {
    const campo = document.querySelector<HTMLElement>('[aria-invalid="true"]');
    campo?.focus();
    campo?.scrollIntoView({ block: "center" });
  });
}

function resumenTipo(tipo: TipoPublicacion): string {
  const exigido = EXIGIDO_AL_GUARDAR[tipo];
  return exigido ? `Necesita título, año y ${exigido === "libro" ? "el libro" : exigido}` : "Necesita título y año";
}

function ControlCampo({
  campo,
  valor,
  poner,
  errores,
  required,
  exigidoCvlac,
  sugerencias,
}: {
  campo: CampoFormulario;
  valor: string | string[] | undefined;
  poner: (clave: string, valor: string | string[]) => void;
  errores: string[] | undefined;
  required: boolean;
  exigidoCvlac: boolean;
  sugerencias: string[] | undefined;
}) {
  const idCampo = `campo-${campo.clave}`;
  const texto = typeof valor === "string" ? valor : "";
  const ancho = campo.clase === "lista" || campo.clase === "largo" || campo.clase === "roles" || campo.clave === "titulo";
  const comunes = {
    id: idCampo,
    name: campo.clave,
    required,
    "aria-invalid": errores?.length ? true : undefined,
  } as const;

  return (
    <div className={ancho ? "ancho-completo" : undefined}>
      <CajaCampo
        etiqueta={campo.etiqueta}
        idCampo={idCampo}
        errores={errores}
        ayuda={campo.ayuda}
        required={required}
        exigidoCvlac={exigidoCvlac}
      >
        {(describe) => {
          switch (campo.clase) {
            case "opcion":
            case "mes":
              return (
                <select {...comunes} className="entrada" aria-describedby={describe} value={texto} onChange={(e) => poner(campo.clave, e.target.value)}>
                  <option value="">Sin elegir</option>
                  {campo.opciones?.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.texto}
                    </option>
                  ))}
                </select>
              );
            case "roles": {
              const marcados = Array.isArray(valor) ? valor : [];
              return (
                <div className="chips" role="group" aria-describedby={describe}>
                  {campo.opciones?.map((o) => {
                    const activo = marcados.includes(o.valor);
                    return (
                      <button
                        key={o.valor}
                        type="button"
                        className="chip"
                        aria-pressed={activo}
                        onClick={() => poner(campo.clave, activo ? marcados.filter((m) => m !== o.valor) : [...marcados, o.valor])}
                      >
                        {o.texto}
                      </button>
                    );
                  })}
                </div>
              );
            }
            case "lista":
            case "largo":
              return (
                <>
                  <textarea
                    {...comunes}
                    className="entrada"
                    rows={campo.clase === "largo" ? 4 : 3}
                    maxLength={campo.maximo}
                    aria-describedby={describe}
                    value={texto}
                    onChange={(e) => poner(campo.clave, e.target.value)}
                  />
                  {sugerencias?.length ? (
                    <Sugerencias
                      sugerencias={sugerencias}
                      actuales={texto}
                      agregar={(palabra) => poner(campo.clave, texto.trim() ? `${texto.trimEnd()}\n${palabra}` : palabra)}
                    />
                  ) : null}
                </>
              );
            default:
              return (
                <input
                  {...comunes}
                  className="entrada"
                  type={campo.clase === "fecha" ? "date" : "text"}
                  inputMode={campo.clase === "numero" ? "numeric" : undefined}
                  maxLength={campo.maximo}
                  aria-describedby={describe}
                  value={texto}
                  onChange={(e) => poner(campo.clave, e.target.value)}
                />
              );
          }
        }}
      </CajaCampo>
    </div>
  );
}

function Sugerencias({ sugerencias, actuales, agregar }: { sugerencias: string[]; actuales: string; agregar: (p: string) => void }) {
  const usadas = new Set(actuales.split("\n").map((l) => l.trim()));
  const libres = sugerencias.filter((s) => !usadas.has(s)).slice(0, 12);
  if (libres.length === 0) return null;
  return (
    <div className="chips" style={{ marginTop: 6 }} aria-label="Palabras clave que ya usaste">
      {libres.map((s) => (
        <button key={s} type="button" className="chip" onClick={() => agregar(s)}>
          + {s}
        </button>
      ))}
    </div>
  );
}

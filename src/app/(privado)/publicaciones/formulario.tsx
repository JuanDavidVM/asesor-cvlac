"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { ControlCampo, enfocarPrimerError } from "@/components/registros/control-campo";
import { Aviso, PildoraEstado } from "@/components/ui";
import { actualizarPublicacion, crearPublicacion } from "@/features/publicaciones/acciones";
import { REGLAS, evaluarChecklist } from "@/features/publicaciones/checklist";
import { NOMBRES_TIPO, TIPOS_PUBLICACION, type TipoPublicacion } from "@/features/publicaciones/tipos";

import { EXIGIDO_AL_GUARDAR, aEntrada, aEvaluable, camposDe, type Valores } from "./campos";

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

function resumenTipo(tipo: TipoPublicacion): string {
  const exigido = EXIGIDO_AL_GUARDAR[tipo];
  return exigido ? `Necesita título, año y ${exigido === "libro" ? "el libro" : exigido}` : "Necesita título y año";
}

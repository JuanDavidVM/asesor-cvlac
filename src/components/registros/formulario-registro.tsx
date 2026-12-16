"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition, type ReactNode } from "react";

import { Aviso, PildoraEstado } from "@/components/ui";
import type { Checklist } from "@/features/comun/checklist";

import { aEntrada, aEvaluable, type CampoFormulario, type Valores } from "./campos";
import { ControlCampo, enfocarPrimerError } from "./control-campo";

/** Lo que devuelve guardar: el `id` del registro, o los errores del servidor. */
export type ResultadoGuardar =
  | { ok: true; id: string }
  | { ok: false; mensaje: string; errores: Record<string, string[]> };

interface Props {
  campos: readonly CampoFormulario[];
  valoresIniciales?: Valores;
  /** Lo que Trayecta exige para guardar. */
  exigidosGuardar: readonly string[];
  /** Lo que CvLAC marca con asterisco; el checklist lo dice en vivo. */
  exigidosCvlac: readonly string[];
  /** Datos que no se editan en el formulario, como la clase de formación. */
  fijos?: Record<string, unknown>;
  evaluar: (evaluable: Record<string, string | string[] | boolean | null>) => Checklist;
  guardar: (entrada: Record<string, unknown>) => Promise<ResultadoGuardar>;
  /** Lista a la que se vuelve al guardar o cancelar. */
  volver: string;
  textoGuardar: string;
  reportado?: boolean;
  avisoReportado: string;
  cabecera?: ReactNode;
}

/**
 * Formulario de un registro de la trayectoria, con el checklist de CvLAC en
 * vivo. Al guardar se envía todo: actualizar reemplaza el registro completo.
 */
export function FormularioRegistro({
  campos,
  valoresIniciales = {},
  exigidosGuardar,
  exigidosCvlac,
  fijos = {},
  evaluar,
  guardar,
  volver,
  textoGuardar,
  reportado = false,
  avisoReportado,
  cabecera,
}: Props) {
  const router = useRouter();
  const [valores, setValores] = useState<Valores>(valoresIniciales);
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();

  const entrada = useMemo(() => ({ ...aEntrada(campos, valores), ...fijos }), [campos, valores, fijos]);
  const checklist = useMemo(() => evaluar(aEvaluable(entrada)), [evaluar, entrada]);
  const inactivos = new Set(campos.filter((c) => c.inactivoCuando?.(valores)).map((c) => c.clave));

  function poner(clave: string, valor: string | string[]) {
    setValores((anteriores) => {
      const nuevos = { ...anteriores, [clave]: valor };
      for (const campo of campos) if (campo.inactivoCuando?.(nuevos)) nuevos[campo.clave] = "";
      return nuevos;
    });
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    iniciar(async () => {
      const r = await guardar(entrada);
      if (r.ok) {
        router.push(`${volver}?guardado=${r.id}`);
        router.refresh();
        return;
      }
      setErrores(r.errores);
      setAviso(Object.keys(r.errores).length ? "Revisa los campos marcados." : r.mensaje);
      enfocarPrimerError();
    });
  }

  const exigidoGuardar = new Set(exigidosGuardar);
  const exigidoCvlac = new Set(exigidosCvlac);

  return (
    <form onSubmit={enviar} noValidate className="inicio-rejilla">
      <div className="panel pila">
        {cabecera}
        {reportado ? <Aviso tipo="info">{avisoReportado}</Aviso> : null}
        {aviso ? <Aviso tipo="error">{aviso}</Aviso> : null}
        <div className="rejilla-2">
          {campos.map((campo) => (
            <ControlCampo
              key={campo.clave}
              campo={campo}
              valor={valores[campo.clave]}
              poner={poner}
              errores={errores[campo.clave]}
              required={exigidoGuardar.has(campo.clave)}
              exigidoCvlac={exigidoCvlac.has(campo.clave)}
              inactivo={inactivos.has(campo.clave)}
            />
          ))}
        </div>
        <div className="fila">
          <button className="btn btn-primario" type="submit" disabled={guardando}>
            {guardando ? "Guardando…" : textoGuardar}
          </button>
          <Link className="btn btn-secundario" href={volver}>
            Cancelar
          </Link>
        </div>
        <p className="sutil">
          <span className="req" aria-hidden="true">*</span> Necesario para guardar. Lo demás puedes completarlo después.
        </p>
      </div>

      <aside className="panel formulario-checklist" aria-labelledby="f-checklist" aria-live="polite">
        <div className="seccion-titulo">
          <h2 id="f-checklist">Para cargar en CvLAC</h2>
          <PildoraEstado estado={reportado ? "reportado" : checklist.estado} />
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
    </form>
  );
}

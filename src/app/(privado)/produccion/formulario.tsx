"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { camposDeTipo, camposEvaluables, entradaProducto, sugerenciasDe, valoresDeProducto } from "@/components/productos/campos";
import { ControlCampo, enfocarPrimerError } from "@/components/registros/control-campo";
import type { Valores } from "@/components/registros/campos";
import { Aviso, PildoraEstado } from "@/components/ui";
import { actualizarProducto, crearProducto } from "@/features/productos/acciones";
import { aplica, tipoProducto } from "@/features/productos/catalogo";
import { evaluarProducto } from "@/features/productos/checklist";

/**
 * El botón nombra el tipo si cabe en un móvil («Guardar póster»); con nombres
 * largos dice solo «Guardar», porque el título ya lo nombra y el botón no se
 * parte en dos líneas.
 */
const MAXIMO_NOMBRE_EN_BOTON = 24;
export const textoGuardar = (nombre: string) =>
  nombre.length <= MAXIMO_NOMBRE_EN_BOTON ? `Guardar ${nombre.toLowerCase()}` : "Guardar";

interface Props {
  tipo: string;
  /** Sin `producto`, crea; con él, reemplaza su contenido. */
  producto?: { id: string; titulo: string; campos: Record<string, unknown>; reportadoEn: Date | null };
  /** Al crear un producto que va dentro de otro. */
  padreId?: string | null;
  /** A dónde se vuelve al guardar o cancelar. */
  volver: string;
}

/**
 * Formulario de cualquier tipo del catálogo. Los campos y el checklist en vivo
 * salen del catálogo; el servidor vuelve a validar todo al guardar.
 */
export function FormularioProducto({ tipo: clave, producto, padreId = null, volver }: Props) {
  const tipo = tipoProducto(clave)!;
  const router = useRouter();
  const campos = useMemo(() => camposDeTipo(tipo), [tipo]);
  const sugerencias = useMemo(() => sugerenciasDe(tipo), [tipo]);
  const [valores, setValores] = useState<Valores>(() => (producto ? valoresDeProducto(tipo, producto) : {}));
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [aviso, setAviso] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();
  const reportado = Boolean(producto?.reportadoEn);

  const checklist = useMemo(
    () => evaluarProducto({ tipo: tipo.clave, campos: camposEvaluables(tipo, valores), reportadoEn: producto?.reportadoEn ?? null }),
    [tipo, valores, producto?.reportadoEn],
  );
  // Los campos que dependen de otro (como la información del registro) solo se muestran si aplican.
  const visibles = useMemo(() => {
    const actuales = camposEvaluables(tipo, valores);
    const porClave = new Map(tipo.campos.map((c) => [c.clave, c]));
    return campos.filter((c) => {
      const def = porClave.get(c.clave);
      return !def || aplica(def, actuales);
    });
  }, [tipo, campos, valores]);
  const exigidosCvlac = useMemo(() => new Set(tipo.campos.filter((c) => c.cvlac === "obligatorio").map((c) => c.clave)), [tipo]);

  const poner = (k: string, v: string | string[]) => setValores((actual) => ({ ...actual, [k]: v }));

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setAviso(null);
    iniciar(async () => {
      const entrada = entradaProducto(tipo, valores, producto ? null : padreId);
      const r = producto ? await actualizarProducto(producto.id, entrada) : await crearProducto(entrada);
      if (r.ok) {
        router.push(`${volver}${volver.includes("?") ? "&" : "?"}guardado=${r.datos.producto.id}`);
        router.refresh();
        return;
      }
      setErrores(r.errores);
      setAviso(Object.keys(r.errores).length ? "Revisa los campos marcados." : r.mensaje);
      enfocarPrimerError();
    });
  }

  return (
    <form onSubmit={guardar} noValidate className="inicio-rejilla">
      <div className="panel pila">
        <div>
          <span className="sutil">Tipo</span>
          <div>
            <b>{tipo.nombre}</b>
          </div>
          <span className="sutil">En CvLAC: {tipo.ruta}</span>
        </div>
        {tipo.nota ? <Aviso tipo="info">{tipo.nota}</Aviso> : null}
        {reportado ? <Aviso tipo="info">Ya está marcado como reportado. Si cambias algo, corrígelo también en CvLAC.</Aviso> : null}
        {aviso ? <Aviso tipo="error">{aviso}</Aviso> : null}
        {errores.padreId?.length ? <Aviso tipo="error">{errores.padreId[0]}</Aviso> : null}
        <div className="rejilla-2">
          {visibles.map((campo) => (
            <ControlCampo
              key={campo.clave}
              campo={campo}
              valor={valores[campo.clave]}
              poner={poner}
              errores={errores[campo.clave]}
              required={campo.clave === "titulo"}
              exigidoCvlac={exigidosCvlac.has(campo.clave)}
              sugerencias={sugerencias[campo.clave]}
            />
          ))}
        </div>
        {tipo.soportes?.length ? (
          <p className="sutil">
            CvLAC pide adjuntar: {tipo.soportes.join("; ")}. Súbelos como evidencias después de guardar.
          </p>
        ) : null}
        <div className="fila">
          <button className="btn btn-primario" type="submit" disabled={guardando}>
            {guardando ? "Guardando…" : producto ? "Guardar cambios" : textoGuardar(tipo.nombre)}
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
          <PildoraEstado estado={checklist.estado} />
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { enfocarPrimerError } from "@/components/registros/control-campo";
import { leerOpcion, valorOpcion, type OpcionRegistro } from "@/components/registros/ligados";
import { SelectorRegistro } from "@/components/registros/selector-registro";
import { Aviso, CajaCampo, Campo, fechaCorta } from "@/components/ui";
import { actualizarRecordatorio, crearRecordatorio } from "@/features/recordatorios/acciones";
import type { Recordatorio } from "@/features/recordatorios/casos-de-uso";
import { ANTELACIONES_AVISO, MAXIMOS, NOMBRES_ANTELACION } from "@/features/recordatorios/tipos";

/**
 * Crear o editar un recordatorio. Al guardar se envía todo: actualizar
 * reemplaza el recordatorio completo, y sin registro elegido queda sin enlace.
 */
export function FormularioRecordatorio({
  recordatorio,
  opciones,
  registroInicial = "",
  fechaInicial = "",
  volver,
}: {
  recordatorio?: Recordatorio;
  opciones: OpcionRegistro[];
  /** `tipo:id` del registro desde el que se pidió el recordatorio. */
  registroInicial?: string;
  /** `AAAA-MM-DD` del día elegido en el calendario. */
  fechaInicial?: string;
  /** A dónde se vuelve al guardar o cancelar. */
  volver: string;
}) {
  const router = useRouter();
  const [titulo, setTitulo] = useState(recordatorio?.titulo ?? "");
  const [fecha, setFecha] = useState(recordatorio?.fecha ?? fechaInicial);
  const [nota, setNota] = useState(recordatorio?.nota ?? "");
  const [registro, setRegistro] = useState(recordatorio?.registro ? valorOpcion(recordatorio.registro) : registroInicial);
  const [aviso, setAvisoDias] = useState(recordatorio?.avisoDias == null ? "" : String(recordatorio.avisoDias));
  const [errores, setErrores] = useState<Record<string, string[]>>({});
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();

  // Un registro ligado que ya no está en la lista (borrado entre tanto) se
  // conserva como opción para no perderlo en silencio al guardar.
  const lista =
    recordatorio?.registro && !opciones.some((o) => o.id === recordatorio.registro?.id) ? [...opciones, recordatorio.registro] : opciones;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setMensaje(null);
    const entrada = {
      titulo,
      fecha,
      nota,
      ...(leerOpcion(registro) ?? { registroTipo: null, registroId: null }),
      avisoDias: aviso === "" ? null : Number(aviso),
    };
    iniciar(async () => {
      const r = recordatorio ? await actualizarRecordatorio(recordatorio.id, entrada) : await crearRecordatorio(entrada);
      if (r.ok) {
        // `volver` puede traer ya parámetros, como el mes del calendario.
        router.push(`${volver}${volver.includes("?") ? "&" : "?"}guardado=${r.datos.recordatorio.id}`);
        router.refresh();
        return;
      }
      const { registroTipo = [], registroId = [], ...resto } = r.errores;
      const deRegistro = [...new Set([...registroTipo, ...registroId])];
      setErrores({ ...resto, ...(deRegistro.length ? { registro: deRegistro } : {}) });
      setMensaje(Object.keys(r.errores).length ? "Revisa los campos marcados." : r.mensaje);
      enfocarPrimerError();
    });
  }

  return (
    <form onSubmit={enviar} noValidate className="panel pila" style={{ maxWidth: 680 }}>
      {mensaje ? <Aviso tipo="error">{mensaje}</Aviso> : null}
      <Campo
        etiqueta="Qué hay que hacer"
        name="titulo"
        required
        maxLength={MAXIMOS.titulo}
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        errores={errores.titulo}
        placeholder="Como «Reportar el artículo en CvLAC»"
      />
      <Campo
        etiqueta="Fecha"
        name="fecha"
        type="date"
        required
        min="1900-01-01"
        max="2100-12-31"
        value={fecha}
        onChange={(e) => setFecha(e.target.value)}
        errores={errores.fecha}
        ayuda="El plazo. Puede ser una fecha pasada."
      />
      <SelectorRegistro
        opciones={lista}
        valor={registro}
        poner={setRegistro}
        etiqueta="Registro relacionado"
        vacio="Sin registro"
        ayuda="Opcional. Desde el recordatorio podrás abrir el registro."
        errores={errores.registro}
      />
      <CajaCampo
        etiqueta="Aviso por correo"
        idCampo="campo-avisoDias"
        errores={errores.avisoDias}
        ayuda="Llega al correo de tu cuenta, una sola vez. Si la fecha ya pasó, no se envía."
      >
        {(describe) => (
          <select
            id="campo-avisoDias"
            className="entrada"
            value={aviso}
            onChange={(e) => setAvisoDias(e.target.value)}
            aria-invalid={errores.avisoDias?.length ? true : undefined}
            aria-describedby={describe}
          >
            <option value="">Sin aviso</option>
            {ANTELACIONES_AVISO.map((d) => (
              <option key={d} value={d}>
                {NOMBRES_ANTELACION[d]}
              </option>
            ))}
          </select>
        )}
      </CajaCampo>
      {recordatorio?.avisadoEn ? (
        <Aviso tipo="info">
          El aviso salió el {fechaCorta(recordatorio.avisadoEn)}. Si cambias la fecha o la antelación, se enviará otro.
        </Aviso>
      ) : null}
      <CajaCampo etiqueta="Nota" idCampo="campo-nota" errores={errores.nota} ayuda={`Opcional, hasta ${MAXIMOS.nota} caracteres.`}>
        {(describe) => (
          <textarea
            id="campo-nota"
            className="entrada"
            rows={4}
            maxLength={MAXIMOS.nota}
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            aria-invalid={errores.nota?.length ? true : undefined}
            aria-describedby={describe}
          />
        )}
      </CajaCampo>
      {recordatorio?.estado === "completado" && recordatorio.completadoEn ? (
        <p className="sutil">
          Marcado como hecho el {fechaCorta(recordatorio.completadoEn)}. Guardar no cambia esa marca.
        </p>
      ) : null}
      <div className="fila">
        <button className="btn btn-primario" type="submit" disabled={guardando}>
          {guardando ? "Guardando…" : recordatorio ? "Guardar cambios" : "Crear recordatorio"}
        </button>
        <Link className="btn btn-secundario" href={volver}>
          Cancelar
        </Link>
      </div>
    </form>
  );
}

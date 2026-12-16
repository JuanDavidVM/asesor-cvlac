"use client";

import { desdeRegistro, periodo, texto, type CampoFormulario } from "@/components/registros/campos";
import { FormularioRegistro, type ResultadoGuardar } from "@/components/registros/formulario-registro";
import { ListaRegistros } from "@/components/registros/lista-registros";
import type { ResumenChecklist } from "@/features/comun/checklist";
import {
  actualizarExperiencia,
  borrarExperiencia,
  crearExperiencia,
  marcarExperienciaReportada,
} from "@/features/experiencia/acciones";
import type { Experiencia } from "@/features/experiencia/casos-de-uso";
import { REGLA_EXPERIENCIA, evaluarExperiencia } from "@/features/experiencia/checklist";
import { MAXIMOS, UNIDAD_PREDETERMINADA } from "@/features/experiencia/tipos";

const BASE = "/trayectoria/experiencia";

/** Campos en el orden del formulario de CvLAC. */
const CAMPOS: CampoFormulario[] = [
  { ...texto("institucion", "Institución", MAXIMOS.institucion), ancho: true },
  { clave: "fechaInicio", etiqueta: "Fecha de inicio", clase: "mes-anio" },
  {
    clave: "fechaFin",
    etiqueta: "Fecha de finalización",
    clase: "mes-anio",
    ayuda: "Vacía si sigues allí.",
    inactivoCuando: (v) => v.esActual === "true",
  },
  { clave: "dedicacionHoras", etiqueta: "Horas de dedicación", clase: "numero" },
  texto("dedicacionUnidad", "Unidad de dedicación", MAXIMOS.dedicacionUnidad, "Semanales, mensuales…"),
  { clave: "esActual", etiqueta: "¿Es tu institución actual?", clase: "si-no" },
  { clave: "informacionAdicional", etiqueta: "Información adicional", clase: "largo", maximo: MAXIMOS.informacionAdicional },
];

const resultado = (r: Awaited<ReturnType<typeof crearExperiencia>>): ResultadoGuardar =>
  r.ok ? { ok: true, id: r.datos.experiencia.id } : r;

export function FormularioExperiencia({ experiencia }: { experiencia?: Experiencia }) {
  const id = experiencia?.id;
  return (
    <FormularioRegistro
      campos={CAMPOS}
      valoresIniciales={experiencia ? desdeRegistro(CAMPOS, experiencia) : { dedicacionUnidad: UNIDAD_PREDETERMINADA }}
      exigidosGuardar={["institucion"]}
      exigidosCvlac={REGLA_EXPERIENCIA.obligatorios}
      evaluar={(v) => evaluarExperiencia({ ...v, reportadoEn: null })}
      guardar={async (entrada) => resultado(id ? await actualizarExperiencia(id, entrada) : await crearExperiencia(entrada))}
      volver={BASE}
      textoGuardar={id ? "Guardar cambios" : "Guardar experiencia"}
      reportado={experiencia?.checklist.estado === "reportado"}
      avisoReportado="Esta experiencia ya está marcada como reportada. Si cambias algo, corrígelo también en CvLAC."
    />
  );
}

export function ListaExperiencia({
  experiencias,
  resumen,
  guardado,
}: {
  experiencias: Experiencia[];
  resumen: ResumenChecklist;
  guardado: string | null;
}) {
  return (
    <ListaRegistros
      filas={experiencias.map((e) => ({
        id: e.id,
        titulo: e.institucion,
        detalle: [
          periodo(e.fechaInicio, e.fechaFin, e.esActual),
          e.dedicacionHoras ? `${e.dedicacionHoras} h ${e.dedicacionUnidad?.toLowerCase() ?? ""}`.trim() : "",
        ]
          .filter(Boolean)
          .join(" · "),
        checklist: e.checklist,
        reportadoEn: e.reportadoEn,
      }))}
      resumen={resumen}
      base={BASE}
      nombres={{ singular: "experiencia", plural: "experiencias", femenino: true }}
      marcar={(id, reportado) => marcarExperienciaReportada(id, { reportada: reportado })}
      borrar={borrarExperiencia}
      guardado={guardado}
      buscarPor="institución"
    />
  );
}

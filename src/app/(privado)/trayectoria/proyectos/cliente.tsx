"use client";

import { desdeRegistro, opciones, periodo, texto, type CampoFormulario } from "@/components/registros/campos";
import { FormularioRegistro, type ResultadoGuardar } from "@/components/registros/formulario-registro";
import { ListaRegistros } from "@/components/registros/lista-registros";
import type { ResumenChecklist } from "@/features/comun/checklist";
import {
  actualizarProyecto,
  borrarProyecto,
  crearProyecto,
  marcarProyectoReportado,
} from "@/features/proyectos/acciones";
import type { Proyecto } from "@/features/proyectos/casos-de-uso";
import { REGLA_PROYECTO, evaluarProyecto } from "@/features/proyectos/checklist";
import { MAXIMOS, NOMBRES_TIPO_PROYECTO } from "@/features/proyectos/tipos";

const BASE = "/trayectoria/proyectos";

/** Campos en el orden del formulario de CvLAC, con la institución principal al final. */
const CAMPOS: CampoFormulario[] = [
  { clave: "tipo", etiqueta: "Tipo de proyecto", clase: "opcion", opciones: opciones(NOMBRES_TIPO_PROYECTO), ancho: true },
  { ...texto("titulo", "Título del proyecto", MAXIMOS.titulo) },
  { clave: "fechaInicio", etiqueta: "Fecha de inicio", clase: "mes-anio" },
  { clave: "fechaFin", etiqueta: "Fecha de fin", clase: "mes-anio", ayuda: "Si sigue en curso, la prevista." },
  texto("participacion", "Tu participación en el proyecto", MAXIMOS.participacion, "Como «Investigador principal»."),
  texto("codigo", "Código del proyecto", MAXIMOS.codigo, "El de SIGP o el de la entidad financiadora."),
  {
    clave: "financiacion",
    etiqueta: "El proyecto es",
    clase: "opcion",
    opciones: opciones({ financiado: "Financiado", solidario: "Solidario" }),
  },
  {
    clave: "fuenteFinanciacion",
    etiqueta: "Fuente de financiación",
    clase: "opcion",
    opciones: opciones({ interna: "Interna", externa: "Externa" }),
  },
  texto(
    "tipoParticipacionInstitucion",
    "Tipo de participación de la institución",
    MAXIMOS.tipoParticipacionInstitucion,
    "Como «Financiadora».",
  ),
  texto("institucion", "Institución principal", MAXIMOS.institucion),
  texto("actoNumero", "Número o código del acto administrativo", MAXIMOS.actoNumero),
  { clave: "actoFecha", etiqueta: "Fecha del acto administrativo", clase: "fecha" },
  { clave: "valor", etiqueta: "Valor sin contrapartida", clase: "pesos", ayuda: "En pesos, sin centavos." },
  { clave: "resumen", etiqueta: "Resumen", clase: "largo", maximo: MAXIMOS.resumen },
];

const resultado = (r: Awaited<ReturnType<typeof crearProyecto>>): ResultadoGuardar =>
  r.ok ? { ok: true, id: r.datos.proyecto.id } : r;

export function FormularioProyecto({ proyecto }: { proyecto?: Proyecto }) {
  const id = proyecto?.id;
  return (
    <FormularioRegistro
      campos={CAMPOS}
      valoresIniciales={proyecto ? desdeRegistro(CAMPOS, proyecto) : {}}
      exigidosGuardar={["titulo"]}
      exigidosCvlac={REGLA_PROYECTO.obligatorios}
      evaluar={(v) => evaluarProyecto({ ...v, reportadoEn: null })}
      guardar={async (entrada) => resultado(id ? await actualizarProyecto(id, entrada) : await crearProyecto(entrada))}
      volver={BASE}
      textoGuardar={id ? "Guardar cambios" : "Guardar proyecto"}
      reportado={proyecto?.checklist.estado === "reportado"}
      avisoReportado="Este proyecto ya está marcado como reportado. Si cambias algo, corrígelo también en CvLAC."
    />
  );
}

export function ListaProyectos({
  proyectos,
  resumen,
  guardado,
}: {
  proyectos: Proyecto[];
  resumen: ResumenChecklist;
  guardado: string | null;
}) {
  return (
    <ListaRegistros
      filas={proyectos.map((p) => ({
        id: p.id,
        titulo: p.titulo,
        detalle: [p.tipo ? NOMBRES_TIPO_PROYECTO[p.tipo] : "", periodo(p.fechaInicio, p.fechaFin), p.institucion ?? ""]
          .filter(Boolean)
          .join(" · "),
        checklist: p.checklist,
        reportadoEn: p.reportadoEn,
      }))}
      resumen={resumen}
      base={BASE}
      nombres={{ singular: "proyecto", plural: "proyectos", femenino: false }}
      marcar={(id, reportado) => marcarProyectoReportado(id, { reportado })}
      borrar={borrarProyecto}
      guardado={guardado}
      buscarPor="título o institución"
    />
  );
}

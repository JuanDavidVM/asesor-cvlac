"use client";

import { useState } from "react";

import { desdeRegistro, lista, periodo, texto, type CampoFormulario } from "@/components/registros/campos";
import { FormularioRegistro, type ResultadoGuardar } from "@/components/registros/formulario-registro";
import { ListaRegistros } from "@/components/registros/lista-registros";
import type { ResumenChecklist } from "@/features/comun/checklist";
import {
  actualizarFormacion,
  borrarFormacion,
  crearFormacion,
  marcarFormacionReportada,
} from "@/features/formacion/acciones";
import type { Formacion } from "@/features/formacion/casos-de-uso";
import { REGLAS_FORMACION, evaluarFormacion } from "@/features/formacion/checklist";
import { CLASES_FORMACION, MAXIMOS, NOMBRES_CLASE, type ClaseFormacion } from "@/features/formacion/tipos";

const BASE = "/trayectoria/formacion";

/** Campos en el orden de los formularios de CvLAC (docs/referencia-cvlac.md). */
function camposDe(clase: ClaseFormacion): CampoFormulario[] {
  const complementaria = clase === "complementaria";
  return [
    texto("nivel", "Formación, perfeccionamiento o posgrado", MAXIMOS.nivel, "Como lo nombra CvLAC: pregrado, maestría, doctorado…"),
    texto("institucion", "Institución", MAXIMOS.institucion),
    texto("municipio", "Municipio", MAXIMOS.municipio),
    ...(complementaria ? [texto("programa", "Programa académico", MAXIMOS.programa)] : []),
    { ...texto("titulo", "Título obtenido", MAXIMOS.titulo), ancho: true },
    { clave: "intensidadHoraria", etiqueta: "Intensidad horaria semanal", clase: "numero", ayuda: "Horas por semana." },
    { clave: "fechaInicio", etiqueta: "Fecha de inicio", clase: "mes-anio" },
    { clave: "fechaGraduacion", etiqueta: "Fecha de graduación", clase: "mes-anio", ayuda: "Vacía mientras está en curso." },
    ...(complementaria
      ? ([
          texto("promedio", "Promedio acumulado", MAXIMOS.promedio, "Como 4,2."),
          { clave: "tiempoCursado", etiqueta: "Tiempo que lleva, si no ha concluido", clase: "numero" },
          texto("unidadTiempo", "Unidad de ese tiempo", MAXIMOS.unidadTiempo, "Semestres, años, meses…"),
        ] satisfies CampoFormulario[])
      : []),
    lista("palabrasClave", "Palabras clave", "Una por línea."),
    lista("areasConocimiento", "Áreas de conocimiento", "Una por línea, en orden de relevancia."),
    lista("sectoresAplicacion", "Sectores de aplicación", "Uno por línea."),
  ];
}

const resultado = (r: Awaited<ReturnType<typeof crearFormacion>>): ResultadoGuardar =>
  r.ok ? { ok: true, id: r.datos.formacion.id } : r;

export function FormularioFormacion({ formacion }: { formacion?: Formacion }) {
  const [clase, setClase] = useState<ClaseFormacion | null>(formacion?.clase ?? null);

  if (!clase) {
    return (
      <section className="panel" aria-labelledby="f-clase">
        <h2 id="f-clase" style={{ fontSize: 16, marginBottom: 12 }}>
          ¿Qué formación vas a registrar?
        </h2>
        <div className="tipos">
          {CLASES_FORMACION.map((c) => (
            <button key={c} type="button" className="tipo-boton" onClick={() => setClase(c)}>
              <b>{NOMBRES_CLASE[c]}</b>
              <small>{c === "academica" ? "Pregrado y posgrado" : "Cursos, diplomados y otros programas"}</small>
            </button>
          ))}
        </div>
      </section>
    );
  }

  const campos = camposDe(clase);
  const id = formacion?.id;
  return (
    <FormularioRegistro
      key={clase}
      campos={campos}
      valoresIniciales={formacion ? desdeRegistro(campos, formacion) : {}}
      exigidosGuardar={["titulo", "institucion"]}
      exigidosCvlac={REGLAS_FORMACION[clase].obligatorios}
      fijos={{ clase }}
      evaluar={(v) => evaluarFormacion({ ...v, clase, reportadoEn: null })}
      guardar={async (entrada) => resultado(id ? await actualizarFormacion(id, entrada) : await crearFormacion(entrada))}
      volver={BASE}
      textoGuardar={id ? "Guardar cambios" : "Guardar formación"}
      reportado={formacion?.checklist.estado === "reportado"}
      avisoReportado="Esta formación ya está marcada como reportada. Si cambias algo, corrígelo también en CvLAC."
      cabecera={
        <div className="fila entre">
          <div>
            <span className="sutil">Clase</span>
            <div>
              <b>{NOMBRES_CLASE[clase]}</b>
            </div>
          </div>
          {!id ? (
            <button type="button" className="btn btn-fantasma btn-sm" onClick={() => setClase(null)}>
              Cambiar
            </button>
          ) : null}
        </div>
      }
    />
  );
}

export function ListaFormacion({
  formaciones,
  resumen,
  guardado,
}: {
  formaciones: Formacion[];
  resumen: ResumenChecklist;
  guardado: string | null;
}) {
  return (
    <ListaRegistros
      filas={formaciones.map((f) => ({
        id: f.id,
        titulo: f.titulo,
        detalle: [NOMBRES_CLASE[f.clase], f.institucion, periodo(f.fechaInicio, f.fechaGraduacion)].filter(Boolean).join(" · "),
        checklist: f.checklist,
        reportadoEn: f.reportadoEn,
      }))}
      resumen={resumen}
      base={BASE}
      nombres={{ singular: "formación", plural: "formaciones", femenino: true }}
      marcar={(id, reportado) => marcarFormacionReportada(id, { reportada: reportado })}
      borrar={borrarFormacion}
      guardado={guardado}
      buscarPor="título o institución"
    />
  );
}

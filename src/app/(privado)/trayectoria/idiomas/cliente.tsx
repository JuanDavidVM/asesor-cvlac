"use client";

import { desdeRegistro, opciones, texto, type CampoFormulario } from "@/components/registros/campos";
import { FormularioRegistro, type ResultadoGuardar } from "@/components/registros/formulario-registro";
import { ListaRegistros } from "@/components/registros/lista-registros";
import type { ResumenChecklist } from "@/features/comun/checklist";
import { actualizarIdioma, borrarIdioma, crearIdioma, marcarIdiomaReportado } from "@/features/idiomas/acciones";
import type { Idioma } from "@/features/idiomas/casos-de-uso";
import { REGLA_IDIOMA, evaluarIdioma } from "@/features/idiomas/checklist";
import { HABILIDADES, MAXIMO_IDIOMA, NOMBRES_NIVEL } from "@/features/idiomas/tipos";

const BASE = "/trayectoria/idiomas";

const NOMBRES_HABILIDAD = { lectura: "Lectura", escritura: "Escritura", habla: "Habla", escucha: "Escucha" } as const;

const CAMPOS: CampoFormulario[] = [
  { ...texto("idioma", "Idioma", MAXIMO_IDIOMA, "Como «Inglés». Cada idioma va una sola vez."), ancho: true },
  ...HABILIDADES.map(
    (h): CampoFormulario => ({
      clave: h,
      etiqueta: `Nivel de ${h}`,
      clase: "opcion",
      opciones: opciones(NOMBRES_NIVEL),
    }),
  ),
];

const resultado = (r: Awaited<ReturnType<typeof crearIdioma>>): ResultadoGuardar =>
  r.ok ? { ok: true, id: r.datos.idioma.id } : r;

export function FormularioIdioma({ idioma }: { idioma?: Idioma }) {
  const id = idioma?.id;
  return (
    <FormularioRegistro
      campos={CAMPOS}
      valoresIniciales={idioma ? desdeRegistro(CAMPOS, idioma) : {}}
      exigidosGuardar={REGLA_IDIOMA.obligatorios}
      exigidosCvlac={REGLA_IDIOMA.obligatorios}
      evaluar={(v) => evaluarIdioma({ ...v, reportadoEn: null })}
      guardar={async (entrada) => resultado(id ? await actualizarIdioma(id, entrada) : await crearIdioma(entrada))}
      volver={BASE}
      textoGuardar={id ? "Guardar cambios" : "Guardar idioma"}
      reportado={idioma?.checklist.estado === "reportado"}
      avisoReportado="Este idioma ya está marcado como reportado. Si cambias algo, corrígelo también en CvLAC."
    />
  );
}

export function ListaIdiomas({
  idiomas,
  resumen,
  guardado,
}: {
  idiomas: Idioma[];
  resumen: ResumenChecklist;
  guardado: string | null;
}) {
  return (
    <ListaRegistros
      filas={idiomas.map((i) => ({
        id: i.id,
        titulo: i.idioma,
        detalle: HABILIDADES.map((h) => `${NOMBRES_HABILIDAD[h]}: ${NOMBRES_NIVEL[i[h]].toLowerCase()}`).join(" · "),
        checklist: i.checklist,
        reportadoEn: i.reportadoEn,
      }))}
      resumen={resumen}
      base={BASE}
      nombres={{ singular: "idioma", plural: "idiomas", femenino: false }}
      marcar={(id, reportado) => marcarIdiomaReportado(id, { reportado })}
      borrar={borrarIdioma}
      guardado={guardado}
      buscarPor="idioma"
    />
  );
}

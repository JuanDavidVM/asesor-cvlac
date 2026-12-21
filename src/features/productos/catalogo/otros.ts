import { anioMes, buscador, SECTORES } from "./comunes";
import { CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Otros datos y reconocimientos (etapa 5.7): estancia posdoctoral y
 * reconocimientos o premios. Referencia: docs/referencia-cvlac.md, «Otros datos
 * y reconocimientos».
 */
const [, PALABRAS, AREAS] = CAMPOS_DESPUES_DE_GUARDAR as [Campo, Campo, Campo, Campo];

export const TIPOS_OTROS: readonly TipoProducto[] = [
  {
    clave: "estancia_posdoctoral",
    nombre: "Estancia posdoctoral",
    familia: "otros",
    ruta: "Datos generales › Estancias posdoctorales",
    titulo: { etiqueta: "Título de la investigación posdoctoral realizada" },
    fecha: "fechaInicio",
    campos: [
      buscador("institucion", "Institución", "obligatorio"),
      buscador("programaAcademico", "Programa académico", "obligatorio"),
      buscador("municipio", "Municipio", "obligatorio"),
      anioMes("fechaInicio", "Fecha de inicio"),
      { clave: "fechaFin", etiqueta: "Fecha de finalización", tipo: "anio_mes", despuesDe: "fechaInicio" },
      { clave: "productos", etiqueta: "Productos desarrollados en la estancia", tipo: "texto_largo", max: 4000 },
      {
        clave: "tiempoTranscurrido",
        etiqueta: "Tiempo que lleva, si no ha concluido",
        tipo: "numero",
        min: 1,
        max: 999,
        ayuda: "Solo el número; la unidad va en el campo siguiente.",
      },
      { clave: "unidadTiempo", etiqueta: "Unidad de tiempo", tipo: "lista_abierta", ayuda: "Como la nombra la lista de CvLAC." },
      { clave: "becado", etiqueta: "Becado", tipo: "si_no" },
      PALABRAS,
      AREAS,
      SECTORES,
    ],
  },
  {
    clave: "reconocimiento",
    nombre: "Reconocimiento o premio",
    familia: "otros",
    ruta: "Reconocimientos › Reconocimientos y premios",
    titulo: { etiqueta: "Nombre del reconocimiento" },
    fecha: "fecha",
    campos: [
      anioMes("fecha", "Fecha de obtención (año y mes)"),
      buscador("institucion", "Institución"),
      { clave: "ambito", etiqueta: "Ámbito", tipo: "lista_abierta", sugerencias: ["Nacional"] },
      { clave: "interno", etiqueta: "Es un reconocimiento interno (otorgado por la institución)", tipo: "si_no" },
    ],
  },
];

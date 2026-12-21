import { AYUDA_BUSCADOR, CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Actividades de formación y actividades como evaluador (etapa 5.3).
 * Referencia: docs/referencia-cvlac.md, «Actividades de formación» y
 * «Actividades como evaluador».
 *
 * Las listas cuyas opciones no se vieron en las capturas van como
 * `lista_abierta`, con la opción por defecto de CvLAC como sugerencia. Ninguno
 * de estos formularios pide adjuntar soportes.
 */
const [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS] = CAMPOS_DESPUES_DE_GUARDAR as [Campo, Campo, Campo, Campo];

const FORMACION = "Actividades de formación";
const EVALUADOR = "Actividades como evaluador";

/** Año obligatorio y mes opcional, como las dos listas de CvLAC. */
const fecha: Campo = { clave: "fecha", etiqueta: "Año y mes", tipo: "anio_mes", cvlac: "obligatorio" };

/** Idioma, país, medio, sitio web y DOI: el bloque que repiten varios formularios. */
const difusion: readonly Campo[] = [
  { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] },
  { clave: "pais", etiqueta: "País", tipo: "lista_abierta", sugerencias: ["Colombia"] },
  { clave: "medioDivulgacion", etiqueta: "Medio de divulgación", tipo: "lista_abierta", sugerencias: ["Papel"] },
  { clave: "url", etiqueta: "Sitio web", tipo: "url" },
  { clave: "doi", etiqueta: "DOI", tipo: "doi" },
];

const buscador = (clave: string, etiqueta: string, cvlac?: "obligatorio"): Campo => ({
  clave,
  etiqueta,
  tipo: "texto",
  max: 300,
  ...(cvlac ? { cvlac } : {}),
  ayuda: AYUDA_BUSCADOR,
});

/** Lo que piden tras guardar los formularios de evaluador, además de palabras y áreas. */
const despuesDeEvaluar = (coautores: string): Campo[] => [
  PALABRAS,
  { clave: "coautores", etiqueta: "Coautores", tipo: "personas", ayuda: coautores },
  AREAS,
  { clave: "sectores", etiqueta: "Sectores de aplicación", tipo: "textos", max: 10, largo: 200 },
  RECONOCIMIENTOS,
  { clave: "comunidades", etiqueta: "Comunidades", tipo: "textos", max: 10, largo: 200 },
];

export const TIPOS_FORMACION: readonly TipoProducto[] = [
  {
    clave: "trabajo_dirigido",
    nombre: "Trabajo dirigido o tutoría",
    familia: "formacion",
    ruta: `${FORMACION} › Trabajo dirigido/Tutorías`,
    titulo: { etiqueta: "Nombre del trabajo dirigido o tutoría" },
    fecha: "fechaInicio",
    campos: [
      {
        clave: "tipoTrabajo",
        etiqueta: "Tipo de producto",
        tipo: "lista",
        cvlac: "recomendado",
        opciones: [
          { valor: "tesis_doctorado", nombre: "Tesis de doctorado" },
          { valor: "maestria", nombre: "Trabajo de grado de maestría o especialidad clínica" },
          { valor: "pregrado", nombre: "Trabajo de grado de pregrado" },
          { valor: "monografia", nombre: "Monografía de conclusión de curso de perfeccionamiento o especialización" },
          { valor: "iniciacion_cientifica", nombre: "Iniciación científica" },
          { valor: "otro", nombre: "Trabajos dirigidos o tutorías de otro tipo" },
        ],
      },
      { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "anio_mes", cvlac: "obligatorio" },
      { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "anio_mes", despuesDe: "fechaInicio" },
      { clave: "tipoOrientacion", etiqueta: "Tipo de orientación", tipo: "lista_abierta", sugerencias: ["Tutor/director principal"] },
      { clave: "numeroPaginas", etiqueta: "Número de páginas", tipo: "numero", min: 1, max: 99999 },
      buscador("institucion", "Institución donde el estudiante desarrolló el trabajo", "obligatorio"),
      buscador("programaAcademico", "Programa académico", "obligatorio"),
      { clave: "valoracion", etiqueta: "Valoración de la tesis", tipo: "lista_abierta" },
      {
        clave: "orientados",
        etiqueta: "Personas orientadas",
        tipo: "personas",
        cvlac: "recomendado",
        ayuda: "Los estudiantes que dirigiste, «Apellidos, Nombres». CvLAC los pide en «Registrar personas».",
      },
      { clave: "codirectores", etiqueta: "Co-directores", tipo: "personas", ayuda: "«Apellidos, Nombres». CvLAC los pide después de guardar." },
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clave: "curso_corta_duracion",
    nombre: "Curso de corta duración dictado",
    familia: "formacion",
    ruta: `${FORMACION} › Curso de corta duración`,
    titulo: { etiqueta: "Nombre del curso" },
    fecha: "fecha",
    campos: [
      {
        clave: "nivelPrograma",
        etiqueta: "Nivel del programa académico",
        tipo: "lista",
        cvlac: "recomendado",
        opciones: [
          { valor: "extension_extracurricular", nombre: "Extensión extracurricular" },
          { valor: "perfeccionamiento", nombre: "Perfeccionamiento" },
          { valor: "especializacion", nombre: "Especialización" },
          { valor: "otro", nombre: "Otro" },
        ],
      },
      fecha,
      ...difusion,
      buscador("ciudad", "Ciudad o municipio"),
      { clave: "participacionAutores", etiqueta: "Participación de los autores", tipo: "lista_abierta", sugerencias: ["Docente"] },
      { clave: "duracionSemanas", etiqueta: "Duración (semanas)", tipo: "numero", min: 1, max: 520 },
      { clave: "finalidad", etiqueta: "Finalidad", tipo: "texto", max: 300 },
      { clave: "lugar", etiqueta: "Lugar", tipo: "texto", max: 200 },
      buscador("institucionFinanciadora", "Institución financiadora"),
      COAUTORES,
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clave: "asesoria_ondas",
    nombre: "Asesoría al programa Ondas",
    familia: "formacion",
    ruta: `${FORMACION} › Asesoría al programa Ondas`,
    titulo: { etiqueta: "Nombre del proyecto del programa Ondas" },
    fecha: "fechaInicio",
    campos: [
      buscador("institucion", "Institución donde se realiza", "obligatorio"),
      buscador("ciudad", "Ciudad o municipio", "obligatorio"),
      { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "fecha", despuesDe: "fechaInicio" },
      { clave: "participoFeria", etiqueta: "Participó en feria", tipo: "lista_abierta", sugerencias: ["Nacional"] },
      { clave: "nombreFerias", etiqueta: "Nombre de las ferias", tipo: "texto_largo" },
      { clave: "resultados", etiqueta: "Resultados de la asesoría", tipo: "texto_largo" },
    ],
  },
];

export const TIPOS_EVALUACION: readonly TipoProducto[] = [
  {
    clave: "jurado_trabajo_grado",
    nombre: "Jurado de trabajo de grado o tesis",
    familia: "evaluacion",
    ruta: `${EVALUADOR} › Jurado/Comisión evaluadora de trabajo de grado y Tesis`,
    titulo: { etiqueta: "Título del trabajo" },
    fecha: "fecha",
    campos: [
      { clave: "nivel", etiqueta: "Nivel", tipo: "lista_abierta", sugerencias: ["Pregrado"] },
      { clave: "tipoTrabajo", etiqueta: "Tipo de trabajo presentado", tipo: "lista_abierta", sugerencias: ["Proyecto de Grado/Tesis"] },
      fecha,
      ...difusion,
      { clave: "orientado", etiqueta: "Nombre del orientado", tipo: "texto", max: 200, cvlac: "recomendado" },
      buscador("institucion", "Institución", "obligatorio"),
      buscador("programaAcademico", "Programa académico", "obligatorio"),
      ...despuesDeEvaluar("Los demás jurados, «Apellidos, Nombres»."),
    ],
  },
  {
    clave: "par_evaluador",
    nombre: "Par evaluador",
    familia: "evaluacion",
    ruta: `${EVALUADOR} › Par evaluador`,
    titulo: { etiqueta: "Nombre para reconocerlo en Trayecta" },
    fecha: "fecha",
    campos: [
      { clave: "ambito", etiqueta: "Ámbito", tipo: "lista_abierta", sugerencias: ["Nacional"] },
      { clave: "parEvaluadorDe", etiqueta: "Par evaluador de", tipo: "lista_abierta", cvlac: "obligatorio", ayuda: "Lo que evaluaste, como lo nombra la lista de CvLAC." },
      fecha,
    ],
    nota: "CvLAC no pide nombre: el que escribas solo sirve para encontrarlo en Trayecta. Para figurar como par evaluador reconocido por MinCiencias no se registra un producto: hay que tener las áreas de actuación en Datos generales de CvLAC.",
  },
  {
    clave: "comite_evaluacion",
    nombre: "Participación en comité de evaluación",
    familia: "evaluacion",
    ruta: `${EVALUADOR} › Participación en comité de evaluación`,
    titulo: { etiqueta: "Nombre del comité o de la evaluación" },
    fecha: "fecha",
    campos: [
      {
        clave: "tipoComite",
        etiqueta: "Tipo",
        tipo: "lista",
        cvlac: "recomendado",
        opciones: [
          { valor: "profesor_titular", nombre: "Profesor titular" },
          { valor: "concurso_docente", nombre: "Concurso docente" },
          { valor: "jefe_catedra", nombre: "Jefe de cátedra" },
          { valor: "evaluacion_cursos", nombre: "Evaluación de cursos" },
          { valor: "acreditacion_programas", nombre: "Acreditación de programas" },
          { valor: "asignacion_becas", nombre: "Asignación de becas" },
          { valor: "otra", nombre: "Otra" },
        ],
      },
      fecha,
      ...difusion,
      buscador("institucion", "Institución"),
      ...despuesDeEvaluar("Los demás miembros del comité, «Apellidos, Nombres»."),
    ],
  },
];

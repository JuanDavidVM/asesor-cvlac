import { AYUDA_BUSCADOR, CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Evento científico como en CvLAC: se registra el evento y dentro van sus
 * productos (presentación de trabajo, póster, capítulo de memoria).
 * Referencia: docs/referencia-cvlac.md, «Evento científico». Las opciones de
 * las listas salen del bot de carga (`cvlac_bot`, 2026-11-25), que llena este
 * formulario en CvLAC: ver docs/bot-cvlac.md.
 */
export const ROLES_EVENTO = [
  { valor: "organizador", nombre: "Organizador" },
  { valor: "ponente_magistral", nombre: "Ponente magistral" },
  { valor: "ponente", nombre: "Ponente" },
  { valor: "asistente", nombre: "Asistente" },
  { valor: "compilador_memorias", nombre: "Compilador de memorias" },
  { valor: "traductor_simultaneo", nombre: "Traductor simultáneo" },
] as const;

export const TIPOS_EVENTO = [
  { valor: "congreso", nombre: "Congreso" },
  { valor: "seminario", nombre: "Seminario" },
  { valor: "simposio", nombre: "Simposio" },
  { valor: "encuentro", nombre: "Encuentro" },
  { valor: "taller", nombre: "Taller" },
  { valor: "otro", nombre: "Otro" },
] as const;

export const PARTICIPACION_INSTITUCION = [
  { valor: "gestionadora", nombre: "Institución gestionadora (la organiza)" },
  { valor: "patrocinadora", nombre: "Institución patrocinadora" },
] as const;

export const SUBTIPOS_PRESENTACION = [
  { valor: "ponencia", nombre: "Ponencia" },
  { valor: "conferencia", nombre: "Conferencia" },
  { valor: "comunicacion", nombre: "Comunicación" },
  { valor: "otro", nombre: "Otro" },
] as const;

const SIN_CAPTURA =
  "CvLAC abre este formulario después de guardar el evento y aún no tenemos su captura: los campos son los que pedía la ponencia. Revísalos al cargarlo.";

/** Lo que CvLAC pide de la presentación y del póster en el mismo formulario del evento. */
const delEvento = (extra: readonly Campo[] = []): readonly Campo[] => [
  ...extra,
  {
    clave: "fechaPresentacion",
    etiqueta: "Fecha de presentación",
    tipo: "fecha",
    cvlac: "obligatorio",
    ayuda: "Si la constancia no trae el día, pregúntalo o usa el primer día del evento.",
  },
  { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] },
  { clave: "pais", etiqueta: "País", tipo: "lista_abierta", sugerencias: ["Colombia"] },
  CAMPOS_DESPUES_DE_GUARDAR[1]!,
];

export const TIPOS_EVENTO_CATALOGO: readonly TipoProducto[] = [
  {
    clave: "evento_cientifico",
    nombre: "Evento científico",
    familia: "circulacion",
    ruta: "Circulación de conocimiento especializado › Eventos científicos › Crear evento científico",
    titulo: { etiqueta: "Nombre del evento" },
    fecha: "fechaInicio",
    campos: [
      { clave: "tipoEvento", etiqueta: "Tipo de evento", tipo: "lista", opciones: TIPOS_EVENTO, cvlac: "recomendado" },
      {
        clave: "ambito",
        etiqueta: "Ámbito",
        tipo: "lista",
        cvlac: "recomendado",
        opciones: [
          { valor: "nacional", nombre: "Nacional" },
          { valor: "internacional", nombre: "Internacional" },
        ],
      },
      { clave: "ciudad", etiqueta: "Ciudad o municipio", tipo: "texto", max: 120, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
      { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "fecha", despuesDe: "fechaInicio", cvlac: "recomendado", ayuda: "Si duró un día, la misma de inicio." },
      { clave: "lugar", etiqueta: "Lugar del evento", tipo: "texto", max: 200 },
      { clave: "roles", etiqueta: "Tu rol", tipo: "varios", opciones: ROLES_EVENTO, cvlac: "obligatorio" },
      {
        clave: "tipoParticipacionInstitucion",
        etiqueta: "Tipo de participación de la institución",
        tipo: "lista",
        opciones: PARTICIPACION_INSTITUCION,
      },
      { clave: "institucion", etiqueta: "Institución", tipo: "texto", max: 300, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
      { clave: "resumen", etiqueta: "Resumen del evento", tipo: "texto_largo", max: 4000 },
      {
        clave: "integrantes",
        etiqueta: "Otros integrantes",
        tipo: "personas",
        ayuda: "Coautores y demás personas del evento, una por línea como «Apellidos, Nombres». Tú ya vas con tu rol.",
      },
      ...CAMPOS_DESPUES_DE_GUARDAR.slice(1),
    ],
    hijos: ["evento_presentacion", "evento_poster", "evento_capitulo_memoria"],
  },
  {
    clave: "evento_presentacion",
    nombre: "Presentación de trabajo",
    familia: "circulacion",
    ruta: "Evento científico › Registrar presentación de trabajo",
    titulo: { etiqueta: "Título del trabajo" },
    campos: delEvento([{ clave: "subtipo", etiqueta: "Tipo de presentación", tipo: "lista", opciones: SUBTIPOS_PRESENTACION, cvlac: "obligatorio" }]),
    dentroDe: "evento_cientifico",
  },
  {
    clave: "evento_poster",
    nombre: "Póster",
    familia: "circulacion",
    ruta: "Evento científico › Registrar póster",
    titulo: { etiqueta: "Título del póster" },
    campos: delEvento([{ clave: "lugar", etiqueta: "Lugar de presentación", tipo: "texto", max: 200, ayuda: "Si se deja vacío, el del evento." }]),
    dentroDe: "evento_cientifico",
  },
  {
    clave: "evento_capitulo_memoria",
    nombre: "Capítulo de memoria",
    familia: "circulacion",
    ruta: "Evento científico › Productos del evento › Capítulo de memoria",
    titulo: { etiqueta: "Título del capítulo" },
    campos: [
      { clave: "memorias", etiqueta: "Título de las memorias", tipo: "texto", max: 500, cvlac: "recomendado" },
      { clave: "isbn", etiqueta: "ISBN", tipo: "isbn" },
      { clave: "issn", etiqueta: "ISSN", tipo: "issn" },
      { clave: "editorial", etiqueta: "Editorial", tipo: "texto", max: 200 },
      { clave: "paginaInicial", etiqueta: "Página inicial", tipo: "numero", min: 1, max: 99999 },
      { clave: "paginaFinal", etiqueta: "Página final", tipo: "numero", min: 1, max: 99999 },
      { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] },
      { clave: "url", etiqueta: "Sitio web", tipo: "url" },
      { clave: "doi", etiqueta: "DOI", tipo: "doi" },
      CAMPOS_DESPUES_DE_GUARDAR[0]!,
      CAMPOS_DESPUES_DE_GUARDAR[1]!,
    ],
    dentroDe: "evento_cientifico",
    nota: SIN_CAPTURA,
  },
];

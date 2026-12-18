import { AYUDA_BUSCADOR, CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Evento científico como en CvLAC: se registra el evento y dentro van sus
 * productos (presentación de trabajo, póster, capítulo de memoria).
 * Referencia: docs/referencia-cvlac.md, «Evento científico».
 */
export const ROLES_EVENTO = [
  { valor: "organizador", nombre: "Organizador" },
  { valor: "ponente_magistral", nombre: "Ponente magistral" },
  { valor: "ponente", nombre: "Ponente" },
  { valor: "asistente", nombre: "Asistente" },
  { valor: "compilador_memorias", nombre: "Compilador de memorias" },
  { valor: "traductor_simultaneo", nombre: "Traductor simultáneo" },
] as const;

const SIN_CAPTURA =
  "CvLAC abre este formulario después de guardar el evento y aún no tenemos su captura: los campos son los que pedía la ponencia. Revísalos al cargarlo.";

/** Lo común a los productos del evento. */
const delEvento = (extra: readonly Campo[] = []): readonly Campo[] => [
  ...extra,
  { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] },
  { clave: "url", etiqueta: "Sitio web", tipo: "url" },
  { clave: "doi", etiqueta: "DOI", tipo: "doi" },
  CAMPOS_DESPUES_DE_GUARDAR[0]!,
  CAMPOS_DESPUES_DE_GUARDAR[1]!,
];

export const TIPOS_EVENTO: readonly TipoProducto[] = [
  {
    clave: "evento_cientifico",
    nombre: "Evento científico",
    familia: "circulacion",
    ruta: "Circulación de conocimiento especializado › Eventos científicos › Crear evento científico",
    titulo: { etiqueta: "Nombre del evento" },
    fecha: "fechaInicio",
    campos: [
      { clave: "tipoEvento", etiqueta: "Tipo de evento", tipo: "lista_abierta", sugerencias: ["Otro"], ayuda: "Como aparece en la lista de CvLAC." },
      {
        clave: "ambito",
        etiqueta: "Ámbito",
        tipo: "lista",
        opciones: [
          { valor: "nacional", nombre: "Nacional" },
          { valor: "internacional", nombre: "Internacional" },
        ],
      },
      { clave: "ciudad", etiqueta: "Ciudad o municipio", tipo: "texto", max: 120, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
      { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "fecha", despuesDe: "fechaInicio" },
      { clave: "lugar", etiqueta: "Lugar del evento", tipo: "texto", max: 200 },
      { clave: "roles", etiqueta: "Tu rol", tipo: "varios", opciones: ROLES_EVENTO, cvlac: "obligatorio" },
      {
        clave: "tipoParticipacionInstitucion",
        etiqueta: "Tipo de participación de la institución",
        tipo: "lista_abierta",
        sugerencias: ["Institución patrocinadora"],
      },
      { clave: "institucion", etiqueta: "Institución", tipo: "texto", max: 300, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
      { clave: "resumen", etiqueta: "Resumen del evento", tipo: "texto_largo", max: 4000 },
      ...CAMPOS_DESPUES_DE_GUARDAR.slice(1),
    ],
    hijos: ["evento_presentacion", "evento_poster", "evento_capitulo_memoria"],
  },
  {
    clave: "evento_presentacion",
    nombre: "Presentación de trabajo",
    familia: "circulacion",
    ruta: "Evento científico › Productos del evento › Presentación de trabajo",
    titulo: { etiqueta: "Título del trabajo" },
    campos: delEvento(),
    dentroDe: "evento_cientifico",
    nota: SIN_CAPTURA,
  },
  {
    clave: "evento_poster",
    nombre: "Póster",
    familia: "circulacion",
    ruta: "Evento científico › Productos del evento › Póster",
    titulo: { etiqueta: "Título del póster" },
    campos: delEvento(),
    dentroDe: "evento_cientifico",
    nota: SIN_CAPTURA,
  },
  {
    clave: "evento_capitulo_memoria",
    nombre: "Capítulo de memoria",
    familia: "circulacion",
    ruta: "Evento científico › Productos del evento › Capítulo de memoria",
    titulo: { etiqueta: "Título del capítulo" },
    campos: delEvento([
      { clave: "memorias", etiqueta: "Título de las memorias", tipo: "texto", max: 500, cvlac: "recomendado" },
      { clave: "isbn", etiqueta: "ISBN", tipo: "isbn" },
      { clave: "issn", etiqueta: "ISSN", tipo: "issn" },
      { clave: "editorial", etiqueta: "Editorial", tipo: "texto", max: 200 },
      { clave: "paginaInicial", etiqueta: "Página inicial", tipo: "numero", min: 1, max: 99999 },
      { clave: "paginaFinal", etiqueta: "Página final", tipo: "numero", min: 1, max: 99999 },
    ]),
    dentroDe: "evento_cientifico",
    nota: SIN_CAPTURA,
  },
];

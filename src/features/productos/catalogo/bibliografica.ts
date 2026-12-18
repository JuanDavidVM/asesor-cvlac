import { AYUDA_BUSCADOR, CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Producción bibliográfica que no es artículo, capítulo ni libro resultado de
 * investigación (esos siguen en Publicaciones). Referencia:
 * docs/referencia-cvlac.md, «Producción bibliográfica: demás tipos».
 *
 * Las listas cuyas opciones no se vieron en las capturas van como
 * `lista_abierta`, con la opción por defecto de CvLAC como sugerencia.
 */
const [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS] = CAMPOS_DESPUES_DE_GUARDAR as [Campo, Campo, Campo, Campo];

const DEMAS = "Producción bibliográfica › Demás tipos de producción bibliográfica";

const publicacion: Campo = { clave: "publicacion", etiqueta: "Año y mes", tipo: "anio_mes", cvlac: "obligatorio" };
const medioDivulgacion: Campo = { clave: "medioDivulgacion", etiqueta: "Medio de divulgación", tipo: "lista_abierta", sugerencias: ["Papel"] };
const lugarPublicacion: Campo = {
  clave: "lugarPublicacion",
  etiqueta: "Lugar de publicación",
  tipo: "lista_abierta",
  sugerencias: ["Colombia"],
};
const idioma = (clave = "idioma", etiqueta = "Idioma"): Campo => ({
  clave,
  etiqueta,
  tipo: "lista_abierta",
  sugerencias: ["Español", "Inglés", "Portugués"],
});
const paginas = (final: "obligatorio" | undefined): Campo[] => [
  { clave: "paginaInicial", etiqueta: "Página inicial", tipo: "numero", min: 1, max: 99999, cvlac: "obligatorio" },
  { clave: "paginaFinal", etiqueta: "Página final", tipo: "numero", min: 1, max: 99999, ...(final ? { cvlac: final } : {}) },
];
const revista: Campo[] = [
  { clave: "revista", etiqueta: "Revista", tipo: "texto", max: 300, cvlac: "obligatorio", ayuda: `${AYUDA_BUSCADOR} CvLAC la identifica por su ISSN.` },
  { clave: "volumen", etiqueta: "Volumen", tipo: "texto", max: 30, cvlac: "obligatorio" },
  { clave: "fasciculo", etiqueta: "Fascículo", tipo: "texto", max: 30, ayuda: "Escribe N/A si la revista no tiene fascículo." },
];
const editorial: Campo = { clave: "editorial", etiqueta: "Editorial", tipo: "texto", max: 300, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR };
const disciplinas: Campo = {
  clave: "disciplinas",
  etiqueta: "Disciplinas",
  tipo: "textos",
  max: 10,
  largo: 200,
  cvlac: "obligatorio",
  ayuda: "Una por línea. CvLAC las añade una a una.",
};

const NACIONAL = { valor: "editorial_nacional", nombre: "Editorial nacional" };
const INTERNACIONAL = { valor: "editorial_internacional", nombre: "Editorial internacional" };
const medioPublicacion = (opciones = [NACIONAL, INTERNACIONAL]): Campo => ({
  clave: "medioPublicacion",
  etiqueta: "Medio de publicación del libro",
  tipo: "lista",
  opciones,
});

const REPRESENTANTE = "Certificación emitida por el representante legal";

/** Lo que comparten los libros de esta familia; `extra` va antes de la editorial. */
const libro = (isbn: "obligatorio" | undefined, extra: readonly Campo[] = [], opciones?: Parameters<typeof medioPublicacion>[0]): Campo[] => [
  publicacion,
  { clave: "isbn", etiqueta: "ISBN", tipo: "isbn", ...(isbn ? { cvlac: isbn } : {}) },
  lugarPublicacion,
  medioDivulgacion,
  ...extra,
  medioPublicacion(opciones),
  editorial,
  disciplinas,
];

export const TIPOS_BIBLIOGRAFICA: readonly TipoProducto[] = [
  {
    clave: "boletin_divulgativo",
    nombre: "Boletín divulgativo",
    familia: "bibliografica",
    ruta: `${DEMAS} › Boletín`,
    titulo: { etiqueta: "Nombre del boletín" },
    fecha: "fechaPublicacion",
    campos: [
      { clave: "ambito", etiqueta: "Ámbito", tipo: "lista_abierta", sugerencias: ["Nacional"] },
      { clave: "fechaPublicacion", etiqueta: "Fecha de publicación", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "medioCirculacion", etiqueta: "Medio de circulación", tipo: "lista_abierta", sugerencias: ["Periódico"] },
      { clave: "institucion", etiqueta: "Institución que lo publica", tipo: "texto", max: 300, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
      { clave: "lugarPublicacion", etiqueta: "Lugar de publicación", tipo: "texto", max: 200 },
      { clave: "url", etiqueta: "Sitio web", tipo: "url" },
      COAUTORES,
    ],
  },
  {
    clave: "libro_creacion",
    nombre: "Libro de creación (piloto)",
    familia: "bibliografica",
    ruta: `${DEMAS} › Libro de creación`,
    titulo: { etiqueta: "Título del libro" },
    fecha: "publicacion",
    campos: [
      publicacion,
      { clave: "issn", etiqueta: "ISSN", tipo: "issn" },
      { clave: "isbn", etiqueta: "ISBN", tipo: "isbn" },
      medioDivulgacion,
      lugarPublicacion,
      medioPublicacion(),
      editorial,
      disciplinas,
      AREAS,
      COAUTORES,
      PALABRAS,
    ],
    soportes: ["Certificación de evaluación de pares o de evaluación de un comité editorial", REPRESENTANTE],
  },
  {
    clave: "libro_divulgacion",
    nombre: "Libro de divulgación o compilación de divulgación",
    familia: "bibliografica",
    ruta: `${DEMAS} › Libros de divulgación y/o compilación de divulgación`,
    titulo: { etiqueta: "Título del libro" },
    fecha: "publicacion",
    campos: [...libro("obligatorio"), COAUTORES, PALABRAS, AREAS],
    soportes: [REPRESENTANTE],
  },
  {
    clave: "libro_formacion",
    nombre: "Libro de formación",
    familia: "bibliografica",
    ruta: `${DEMAS} › Libros de formación`,
    titulo: { etiqueta: "Título del libro" },
    fecha: "publicacion",
    campos: [
      ...libro("obligatorio", [
        { clave: "tipoLibro", etiqueta: "Tipo de libro", tipo: "lista_abierta", cvlac: "obligatorio", ayuda: "Como aparece en la lista de CvLAC." },
      ]),
      COAUTORES,
      PALABRAS,
      AREAS,
    ],
    soportes: [REPRESENTANTE],
  },
  {
    clave: "manual_guia",
    nombre: "Manual o guía especializada",
    familia: "bibliografica",
    ruta: `${DEMAS} › Manuales y guías especializadas`,
    titulo: { etiqueta: "Título del manual o guía" },
    fecha: "publicacion",
    campos: [
      ...libro("obligatorio"),
      {
        clave: "proyecto",
        etiqueta: "Proyecto de investigación",
        tipo: "texto",
        max: 500,
        cvlac: "obligatorio",
        ayuda: "CvLAC lo elige de los proyectos de tu currículo: regístralo antes allí.",
      },
      COAUTORES,
      PALABRAS,
      AREAS,
    ],
    soportes: [REPRESENTANTE],
  },
  {
    clave: "otra_publicacion_divulgativa",
    nombre: "Otra publicación divulgativa",
    familia: "bibliografica",
    ruta: `${DEMAS} › Otra publicación divulgativa`,
    titulo: { etiqueta: "Título de la publicación a la que pertenece" },
    fecha: "publicacion",
    campos: [
      {
        clave: "clase",
        etiqueta: "Tipo",
        tipo: "lista",
        opciones: [
          { valor: "epilogo", nombre: "Epílogo" },
          { valor: "introduccion", nombre: "Introducción" },
          { valor: "prologo", nombre: "Prólogo" },
          { valor: "otra", nombre: "Otra" },
        ],
      },
      { clave: "autorPublicacion", etiqueta: "Autor de la publicación", tipo: "texto", max: 300 },
      publicacion,
      COAUTORES,
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clave: "otro_articulo",
    nombre: "Otro artículo publicado",
    familia: "bibliografica",
    ruta: `${DEMAS} › Otro artículo publicado`,
    titulo: { etiqueta: "Título del artículo" },
    fecha: "publicacion",
    campos: [
      {
        clave: "clase",
        etiqueta: "Tipo",
        tipo: "lista",
        cvlac: "obligatorio",
        opciones: [
          { valor: "periodico", nombre: "Periódico de noticias" },
          { valor: "revista_divulgacion", nombre: "Revista de divulgación" },
          { valor: "carta_editor", nombre: "Cartas al editor" },
          { valor: "resena_libro", nombre: "Reseñas de libros" },
          { valor: "columna_opinion", nombre: "Columnas de opinión" },
        ],
      },
      ...paginas("obligatorio"),
      idioma(),
      publicacion,
      ...revista,
      { clave: "serie", etiqueta: "Serie", tipo: "texto", max: 100 },
      { clave: "ciudad", etiqueta: "Ciudad", tipo: "texto", max: 120, ayuda: AYUDA_BUSCADOR },
      medioDivulgacion,
      { clave: "url", etiqueta: "Sitio web", tipo: "url" },
      { clave: "doi", etiqueta: "DOI", tipo: "doi" },
      COAUTORES,
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clave: "otro_capitulo",
    nombre: "Otro capítulo publicado",
    familia: "bibliografica",
    ruta: `${DEMAS} › Otro capítulo publicado`,
    titulo: { etiqueta: "Título del capítulo" },
    fecha: "publicacion",
    campos: [
      ...paginas(undefined),
      { clave: "numeroPaginas", etiqueta: "Número de páginas", tipo: "numero", min: 1, max: 99999, cvlac: "obligatorio" },
      publicacion,
      { clave: "libro", etiqueta: "Libro", tipo: "texto", max: 500, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
      { clave: "serie", etiqueta: "Serie", tipo: "texto", max: 100 },
      { clave: "edicion", etiqueta: "Edición", tipo: "texto", max: 50 },
      lugarPublicacion,
      medioDivulgacion,
      COAUTORES,
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clave: "traduccion",
    nombre: "Traducción",
    familia: "bibliografica",
    ruta: `${DEMAS} › Traducción`,
    titulo: { etiqueta: "Nombre del documento original" },
    fecha: "publicacion",
    campos: [
      {
        clave: "clase",
        etiqueta: "Tipo",
        tipo: "lista",
        cvlac: "obligatorio",
        opciones: [
          { valor: "articulo", nombre: "Artículo" },
          { valor: "libro", nombre: "Libro" },
          { valor: "otra", nombre: "Otra" },
        ],
      },
      { clave: "autorOriginal", etiqueta: "Autor del documento original", tipo: "texto", max: 300 },
      idioma("idiomaTraduccion", "Idioma de la traducción"),
      idioma("idiomaOriginal", "Idioma del documento original"),
      publicacion,
      medioDivulgacion,
      { clave: "edicion", etiqueta: "Edición", tipo: "texto", max: 50 },
      { clave: "serie", etiqueta: "Serie", tipo: "texto", max: 100 },
      COAUTORES,
      PALABRAS,
      AREAS,
    ],
  },
  {
    clave: "nota_cientifica",
    nombre: "Nota científica",
    familia: "bibliografica",
    ruta: "Producción bibliográfica › Nota científica",
    titulo: { etiqueta: "Título de la nota" },
    fecha: "publicacion",
    campos: [
      medioDivulgacion,
      ...paginas("obligatorio"),
      idioma(),
      publicacion,
      { clave: "url", etiqueta: "Sitio web", tipo: "url" },
      { clave: "doi", etiqueta: "DOI", tipo: "doi" },
      ...revista,
      COAUTORES,
    ],
    nota: "El formulario de CvLAC no dice qué pide después de guardar una nota científica. Anota los coautores por si los pide.",
  },
  {
    clave: "traduccion_filologica",
    nombre: "Traducción filológica o edición de fuentes",
    familia: "bibliografica",
    ruta: "Producción bibliográfica › Producción bibliográfica resultado de investigación › Traducciones filológicas y edición de fuentes",
    titulo: { etiqueta: "Título del libro" },
    fecha: "publicacion",
    campos: [
      ...libro("obligatorio", [], [
        NACIONAL,
        { valor: "indexado_bci_scopus", nombre: "Libro indexado en Book Citation Index (BCI) o Scopus" },
        INTERNACIONAL,
      ]),
      COAUTORES,
      PALABRAS,
      AREAS,
    ],
    soportes: ["Certificación de los créditos de la obra", "Certificación de la institución que avala"],
  },
];

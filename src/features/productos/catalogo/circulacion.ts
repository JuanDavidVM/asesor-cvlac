import { AYUDA_BUSCADOR, CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Circulación de conocimiento especializado, salvo el evento científico, que
 * vive en evento.ts (etapa 5.4). Referencia: docs/referencia-cvlac.md,
 * «Circulación de conocimiento especializado».
 *
 * Las listas cuyas opciones no se vieron en las capturas van como
 * `lista_abierta`, con la opción por defecto de CvLAC como sugerencia.
 */
const [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS] = CAMPOS_DESPUES_DE_GUARDAR as [Campo, Campo, Campo, Campo];
const DESPUES = [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS];

const CIRCULACION = "Circulación de conocimiento especializado";

const buscador = (clave: string, etiqueta: string, cvlac?: "obligatorio"): Campo => ({
  clave,
  etiqueta,
  tipo: "texto",
  max: 300,
  ...(cvlac ? { cvlac } : {}),
  ayuda: AYUDA_BUSCADOR,
});
const idioma: Campo = { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] };
const disponibilidad: Campo = { clave: "disponibilidad", etiqueta: "Disponibilidad", tipo: "lista_abierta", sugerencias: ["Restringido"] };
const numeroPaginas: Campo = { clave: "numeroPaginas", etiqueta: "Número de páginas", tipo: "numero", min: 1, max: 99999 };
const numeroContrato = (etiqueta: string): Campo => ({ clave: "numeroContrato", etiqueta, tipo: "texto", max: 100 });

/** El proyecto de investigación que CvLAC elige de la lista del currículo. */
export const PROYECTO_OBLIGATORIO: Campo = {
  clave: "proyecto",
  etiqueta: "Proyecto de investigación",
  tipo: "texto",
  max: 500,
  cvlac: "obligatorio",
  ayuda: "CvLAC lo elige de los proyectos de tu currículo: regístralo antes allí.",
};

export const TIPOS_CIRCULACION: readonly TipoProducto[] = [
  {
    clave: "consultoria",
    nombre: "Consultoría científico-tecnológica",
    familia: "circulacion",
    ruta: `${CIRCULACION} › Consultoría científico-tecnológica`,
    titulo: { etiqueta: "Nombre de la consultoría" },
    fecha: "fechaInicio",
    campos: [
      {
        clave: "clase",
        etiqueta: "Tipo o clase",
        tipo: "lista",
        cvlac: "recomendado",
        opciones: [
          { valor: "servicios_idi", nombre: "Servicios de proyectos de IDI" },
          { valor: "transferencia_tecnologica", nombre: "Acciones de transferencia tecnológica" },
          { valor: "comercializacion_tecnologia", nombre: "Comercialización de tecnología" },
          { valor: "desarrollo_productos", nombre: "Desarrollo de productos" },
          { valor: "analisis_competitividad", nombre: "Análisis de competitividad" },
          { valor: "sistemas_analisis", nombre: "Implementación de sistemas de análisis" },
          { valor: "artes_arquitectura_diseno", nombre: "Consultoría en artes, arquitectura y diseño" },
          { valor: "otro", nombre: "Otro" },
        ],
      },
      idioma,
      buscador("ciudad", "Ciudad"),
      { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "anio_mes", cvlac: "obligatorio" },
      { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "anio_mes", despuesDe: "fechaInicio" },
      disponibilidad,
      { clave: "duracionMeses", etiqueta: "Duración (meses)", tipo: "numero", min: 1, max: 600 },
      numeroContrato("Número del contrato de la consultoría"),
      buscador("institucion", "Institución en la cual prestó el servicio"),
      {
        clave: "productoTiene",
        etiqueta: "El producto tiene",
        tipo: "lista",
        opciones: [
          { valor: "ninguno", nombre: "Ninguno" },
          { valor: "registro", nombre: "Registro" },
          { valor: "patente", nombre: "Patente" },
          { valor: "secreto_empresarial", nombre: "Secreto empresarial" },
        ],
        ayuda: "Si tiene registro, patente o secreto empresarial, CvLAC pide sus datos aparte; aún no se han visto sus campos.",
      },
      ...DESPUES,
    ],
  },
  {
    clave: "documento_trabajo",
    nombre: "Documento de trabajo o policy brief",
    familia: "circulacion",
    ruta: `${CIRCULACION} › Documentos de trabajo`,
    titulo: { etiqueta: "Nombre del documento" },
    fecha: "fecha",
    campos: [
      numeroPaginas,
      { clave: "fecha", etiqueta: "Año y mes", tipo: "anio_mes", cvlac: "obligatorio" },
      { clave: "institucionesParticipantes", etiqueta: "Instituciones participantes", tipo: "texto_largo", max: 2000 },
      { clave: "url", etiqueta: "Sitio web", tipo: "url" },
      { clave: "doi", etiqueta: "DOI", tipo: "doi" },
      ...DESPUES,
    ],
  },
  {
    clave: "edicion",
    nombre: "Edición",
    familia: "circulacion",
    ruta: `${CIRCULACION} › Ediciones`,
    titulo: { etiqueta: "Título de la edición" },
    fecha: "publicacion",
    campos: [
      {
        clave: "clase",
        etiqueta: "Tipo de producto",
        tipo: "lista",
        cvlac: "recomendado",
        opciones: [
          { valor: "libro", nombre: "Libro" },
          { valor: "anales", nombre: "Anales" },
          { valor: "catalogo", nombre: "Catálogo" },
          { valor: "compilacion", nombre: "Compilación" },
          { valor: "enciclopedia", nombre: "Enciclopedia" },
          { valor: "revista", nombre: "Revista" },
          { valor: "otro", nombre: "Otro" },
        ],
      },
      { clave: "publicacion", etiqueta: "Fecha de publicación (año y mes)", tipo: "anio_mes", cvlac: "obligatorio" },
      { clave: "fechaEdicion", etiqueta: "Fecha de edición", tipo: "fecha", cvlac: "obligatorio" },
      idioma,
      {
        clave: "obra",
        etiqueta: "Obra editada",
        tipo: "texto",
        max: 300,
        cvlac: "obligatorio",
        ayuda: `${AYUDA_BUSCADOR} Con el tipo «Libro», CvLAC lo pide como «Libro».`,
      },
      { clave: "url", etiqueta: "Página web", tipo: "url", cvlac: "obligatorio" },
      buscador("editorial", "Editorial", "obligatorio"),
      numeroPaginas,
      buscador("ciudad", "Ciudad"),
      ...DESPUES,
    ],
  },
  {
    clave: "informe_tecnico",
    nombre: "Informe técnico",
    familia: "circulacion",
    ruta: `${CIRCULACION} › Informes › Informe técnico`,
    titulo: { etiqueta: "Nombre del informe" },
    fecha: "fechaPresentacion",
    campos: [
      idioma,
      buscador("ciudad", "Ciudad"),
      { clave: "fechaPresentacion", etiqueta: "Fecha de presentación (año y mes)", tipo: "anio_mes", cvlac: "obligatorio" },
      disponibilidad,
      numeroPaginas,
      numeroContrato("Número del contrato del informe"),
      buscador("institucion", "Institución en la cual prestó el servicio"),
      PROYECTO_OBLIGATORIO,
      ...DESPUES,
    ],
  },
  {
    clave: "secuencia_genetica",
    nombre: "Nueva secuencia genética",
    familia: "circulacion",
    ruta: `${CIRCULACION} › Nueva secuencia genética`,
    titulo: { etiqueta: "Nombre de la secuencia genética" },
    fecha: "fechaObtencion",
    campos: [
      { clave: "fechaObtencion", etiqueta: "Fecha de obtención (año y mes)", tipo: "anio_mes", cvlac: "obligatorio" },
      buscador("ciudad", "Ciudad", "obligatorio"),
      { clave: "baseDatos", etiqueta: "Base de datos donde está el registro", tipo: "texto", max: 300, cvlac: "obligatorio" },
      { clave: "baseDatosUrl", etiqueta: "Sitio web de la base de datos", tipo: "url", cvlac: "obligatorio" },
      buscador("institucionCertificadora", "Institución certificadora", "obligatorio"),
    ],
  },
  {
    clave: "red_conocimiento",
    nombre: "Red de conocimiento especializado",
    familia: "circulacion",
    ruta: `${CIRCULACION} › Redes de conocimiento especializado`,
    titulo: { etiqueta: "Nombre de la red" },
    fecha: "fechaInicio",
    campos: [
      buscador("lugar", "Lugar", "obligatorio"),
      { clave: "ubicacion", etiqueta: "Ubicación de la red", tipo: "lista_abierta", sugerencias: ["Real"] },
      { clave: "url", etiqueta: "Sitio web", tipo: "url" },
      { clave: "activa", etiqueta: "Activa", tipo: "si_no" },
      { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "fecha", cvlac: "obligatorio" },
      {
        clave: "participantes",
        etiqueta: "Participantes",
        tipo: "personas",
        cvlac: "recomendado",
        ayuda: "«Apellidos, Nombres». CvLAC los pide después de guardar.",
      },
      { clave: "comunidades", etiqueta: "Comunidades", tipo: "textos", max: 10, largo: 200 },
    ],
  },
];

import type { Campo, TipoProducto } from "@/features/productos/catalogo";
import { FINANCIACIONES, FUENTES_FINANCIACION, NOMBRES_TIPO_PROYECTO, TIPOS_PROYECTO } from "@/features/proyectos/tipos";
import { NIVELES_IDIOMA, NOMBRES_NIVEL } from "@/features/idiomas/tipos";
import { REGLAS as REGLAS_PUBLICACION } from "@/features/publicaciones/checklist";
import { REGLAS_FORMACION } from "@/features/formacion/checklist";
import { REGLA_EXPERIENCIA } from "@/features/experiencia/checklist";
import { REGLA_PROYECTO } from "@/features/proyectos/checklist";
import { REGLA_IDIOMA } from "@/features/idiomas/checklist";

/**
 * Los tipos que tienen tabla propia (publicaciones, formación, experiencia,
 * proyectos, idiomas y líneas), descritos con la misma forma que el catálogo de
 * productos. Módulo puro.
 *
 * Aquí solo está cómo se llaman y se escriben sus campos. Lo que CvLAC exige
 * sale de las reglas del checklist de cada categoría, para no decirlo dos veces.
 */
export type Clase = "publicacion" | "formacion" | "experiencia" | "proyecto" | "idioma" | "linea" | "producto";

export interface TipoPropio extends Pick<TipoProducto, "clave" | "nombre" | "ruta" | "campos"> {
  clase: Exclude<Clase, "producto">;
  /** El valor de la columna que distingue el tipo dentro de su tabla. */
  variante?: string;
  /** Campo que da nombre al registro. */
  titulo: string;
  /** Sin estos datos el servidor no guarda. */
  minimo: readonly string[];
}

const opciones = (pares: readonly (readonly [string, string])[]) => pares.map(([valor, nombre]) => ({ valor, nombre }));
const texto = (clave: string, etiqueta: string, ayuda?: string): Campo => ({ clave, etiqueta, tipo: "texto", ...(ayuda ? { ayuda } : {}) });
const largo = (clave: string, etiqueta: string): Campo => ({ clave, etiqueta, tipo: "texto_largo" });
const mes = (clave: string, etiqueta: string, ayuda?: string): Campo => ({ clave, etiqueta, tipo: "anio_mes", ...(ayuda ? { ayuda } : {}) });
const lista = (clave: string, etiqueta: string): Campo => ({ clave, etiqueta, tipo: "textos" });

const FECHA = mes("fecha", "Fecha de publicación", "El mes completa lo que pide CvLAC.");
const COAUTORES: Campo = { clave: "coautores", etiqueta: "Autores", tipo: "personas", ayuda: "Uno por línea, como «Apellidos, Nombres». Inclúyete." };
const DOI: Campo = { clave: "doi", etiqueta: "DOI", tipo: "doi", ayuda: "Empieza por 10. Está en la página del artículo." };
const URL_: Campo = { clave: "url", etiqueta: "Enlace", tipo: "url" };
const ISBN: Campo = { clave: "isbn", etiqueta: "ISBN", tipo: "isbn", ayuda: "Está en la página legal del libro." };
const IDIOMA: Campo = { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Español", "Inglés", "Portugués"] };
const MEDIO: Campo = { clave: "medioDivulgacion", etiqueta: "Medio de divulgación", tipo: "lista_abierta", sugerencias: ["Papel", "Electrónico"] };
const PALABRAS = lista("palabrasClave", "Palabras clave");
const AREAS = lista("areasConocimiento", "Áreas de conocimiento");
const RECONOCIMIENTOS = lista("reconocimientos", "Reconocimientos");
const DISCIPLINAS = lista("disciplinas", "Disciplinas");
const PAGINAS: Campo[] = [texto("paginaInicial", "Página inicial"), texto("paginaFinal", "Página final")];
const INSTITUCION = texto("institucion", "Institución");

const BIBLIO = "Producción bibliográfica";
const GENERALES = "Datos generales";
const NIVELES = opciones(NIVELES_IDIOMA.map((n) => [n, NOMBRES_NIVEL[n]] as const));
const nivel = (clave: string, etiqueta: string): Campo => ({ clave, etiqueta, tipo: "lista", opciones: NIVELES });

const FORMACION: Campo[] = [
  texto("titulo", "Título obtenido"),
  INSTITUCION,
  texto("nivel", "Nivel de formación", "Pregrado, especialización, maestría, doctorado…"),
  texto("municipio", "Municipio"),
  { clave: "intensidadHoraria", etiqueta: "Horas por semana", tipo: "numero", min: 1, max: 168 },
  mes("fechaInicio", "Fecha de inicio"),
  mes("fechaGraduacion", "Fecha de grado", "Si sigue en curso, déjala vacía."),
];
const FORMACION_DETALLE = [PALABRAS, AREAS, lista("sectoresAplicacion", "Sectores de aplicación")];

const SIN_CVLAC: readonly TipoPropio[] = [
  {
    clase: "publicacion",
    clave: "articulo",
    variante: "articulo",
    nombre: "Artículo de investigación",
    ruta: `${BIBLIO} › Artículos publicados`,
    titulo: "titulo",
    minimo: ["titulo", "fecha", "revista"],
    campos: [
      texto("titulo", "Título del artículo"),
      texto("revista", "Revista"),
      FECHA,
      { clave: "issn", etiqueta: "ISSN", tipo: "issn", ayuda: "Con la forma 1234-567X. Está en la portada de la revista." },
      DOI,
      COAUTORES,
      texto("volumen", "Volumen"),
      texto("fasciculo", "Fascículo"),
      ...PAGINAS,
      { clave: "tipoArticulo", etiqueta: "Tipo de artículo", tipo: "lista", opciones: opciones([["completo", "Completo"], ["corto", "Corto"], ["revision", "Revisión"], ["caso_clinico", "Caso clínico"]]) },
      IDIOMA,
      MEDIO,
      URL_,
      texto("ciudad", "Ciudad de publicación"),
      texto("serie", "Serie"),
      largo("descripcion", "Descripción"),
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clase: "publicacion",
    clave: "libro",
    variante: "libro",
    nombre: "Libro de investigación",
    ruta: `${BIBLIO} › Libro resultado de investigación`,
    titulo: "titulo",
    minimo: ["titulo", "fecha", "editorial"],
    campos: [
      texto("titulo", "Título del libro"),
      texto("editorial", "Editorial"),
      FECHA,
      ISBN,
      COAUTORES,
      DISCIPLINAS,
      { clave: "medioPublicacion", etiqueta: "Medio de publicación", tipo: "lista", opciones: opciones([["editorial_nacional", "Editorial nacional"], ["indexado_bci_scopus", "Indexado en BCI o Scopus"], ["editorial_internacional", "Editorial internacional"]]) },
      texto("ciudad", "Lugar de publicación"),
      MEDIO,
      DOI,
      URL_,
      largo("descripcion", "Descripción"),
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
  },
  {
    clase: "publicacion",
    clave: "capitulo_libro",
    variante: "capitulo_libro",
    nombre: "Capítulo de libro",
    ruta: `${BIBLIO} › Capítulo en libro resultado de investigación`,
    titulo: "titulo",
    minimo: ["titulo", "fecha", "libro"],
    campos: [
      texto("titulo", "Título del capítulo"),
      texto("libro", "Libro que lo contiene"),
      FECHA,
      ...PAGINAS,
      { clave: "numeroPaginas", etiqueta: "Número de páginas", tipo: "numero", min: 1, max: 9999 },
      DISCIPLINAS,
      COAUTORES,
      texto("editorial", "Editorial"),
      ISBN,
      texto("edicion", "Edición"),
      texto("serie", "Serie"),
      texto("ciudad", "Lugar de publicación"),
      MEDIO,
      DOI,
      URL_,
      largo("descripcion", "Descripción"),
      PALABRAS,
      AREAS,
    ],
  },
  {
    clase: "publicacion",
    clave: "investigacion",
    variante: "investigacion",
    nombre: "Informe de investigación",
    ruta: "Circulación de conocimiento especializado › Informe de investigación",
    titulo: "titulo",
    minimo: ["titulo", "fecha"],
    campos: [texto("titulo", "Título del informe"), FECHA, texto("proyecto", "Proyecto de investigación"), COAUTORES, DOI, URL_, largo("descripcion", "Descripción")],
  },
  {
    clase: "proyecto",
    clave: "proyecto",
    nombre: "Proyecto de investigación",
    ruta: "Proyectos",
    titulo: "titulo",
    minimo: ["titulo"],
    campos: [
      texto("titulo", "Título del proyecto"),
      { clave: "tipo", etiqueta: "Tipo de proyecto", tipo: "lista", opciones: opciones(TIPOS_PROYECTO.map((t) => [t, NOMBRES_TIPO_PROYECTO[t]] as const)) },
      { clave: "participacion", etiqueta: "Tu rol en el proyecto", tipo: "lista_abierta", sugerencias: ["Investigador principal", "Coinvestigador", "Asistente de investigación"] },
      mes("fechaInicio", "Fecha de inicio"),
      mes("fechaFin", "Fecha de cierre", "Puede ser la prevista. Si no la sabes, déjala vacía."),
      { clave: "financiacion", etiqueta: "Financiado o solidario", tipo: "lista", opciones: opciones([[FINANCIACIONES[0], "Financiado"], [FINANCIACIONES[1], "Solidario"]]) },
      { clave: "fuenteFinanciacion", etiqueta: "Fuente de financiación", tipo: "lista", opciones: opciones([[FUENTES_FINANCIACION[0], "Interna"], [FUENTES_FINANCIACION[1], "Externa"]]) },
      texto("institucion", "Institución principal"),
      { clave: "tipoParticipacionInstitucion", etiqueta: "Papel de la institución", tipo: "lista_abierta", sugerencias: ["Ejecutora", "Financiadora"] },
      texto("actoNumero", "Número del acto administrativo"),
      { clave: "actoFecha", etiqueta: "Fecha del acto administrativo", tipo: "fecha" },
      texto("valor", "Valor sin contrapartida", "En pesos, como 1.500.000."),
      largo("resumen", "Resumen"),
      texto("codigo", "Código del proyecto"),
    ],
  },
  {
    clase: "formacion",
    clave: "formacion_academica",
    variante: "academica",
    nombre: "Formación académica",
    ruta: `${GENERALES} › Formación académica`,
    titulo: "titulo",
    minimo: ["titulo", "institucion"],
    campos: [...FORMACION, ...FORMACION_DETALLE],
  },
  {
    clase: "formacion",
    clave: "formacion_complementaria",
    variante: "complementaria",
    nombre: "Formación complementaria",
    ruta: `${GENERALES} › Formación complementaria`,
    titulo: "titulo",
    minimo: ["titulo", "institucion"],
    campos: [
      ...FORMACION,
      texto("programa", "Programa académico"),
      texto("promedio", "Promedio"),
      { clave: "tiempoCursado", etiqueta: "Tiempo cursado", tipo: "numero", min: 1, max: 999 },
      { clave: "unidadTiempo", etiqueta: "Unidad de tiempo", tipo: "lista_abierta", sugerencias: ["Horas", "Días", "Semanas", "Meses", "Semestres", "Años"] },
      ...FORMACION_DETALLE,
    ],
  },
  {
    clase: "experiencia",
    clave: "experiencia",
    nombre: "Experiencia profesional",
    ruta: `${GENERALES} › Experiencia profesional`,
    titulo: "institucion",
    minimo: ["institucion"],
    campos: [
      INSTITUCION,
      mes("fechaInicio", "Fecha de inicio"),
      { clave: "esActual", etiqueta: "¿Trabajas ahí ahora?", tipo: "si_no" },
      mes("fechaFin", "Fecha de fin", "Si trabajas ahí ahora, déjala vacía."),
      { clave: "dedicacionHoras", etiqueta: "Horas de dedicación", tipo: "numero", min: 1, max: 999 },
      { clave: "dedicacionUnidad", etiqueta: "Cada cuánto", tipo: "lista_abierta", sugerencias: ["Semanales", "Mensuales"] },
      { ...largo("informacionAdicional", "Cargo y funciones"), ayuda: "CvLAC lo guarda como información adicional." } as Campo,
    ],
  },
  {
    clase: "idioma",
    clave: "idioma",
    nombre: "Idioma",
    ruta: `${GENERALES} › Idiomas`,
    titulo: "idioma",
    minimo: ["idioma", "lectura", "escritura", "habla", "escucha"],
    campos: [
      { clave: "idioma", etiqueta: "Idioma", tipo: "lista_abierta", sugerencias: ["Inglés", "Portugués", "Francés", "Alemán", "Italiano"] },
      nivel("lectura", "Lees"),
      nivel("escritura", "Escribes"),
      nivel("habla", "Hablas"),
      nivel("escucha", "Entiendes"),
    ],
  },
  {
    clase: "linea",
    clave: "linea_investigacion",
    nombre: "Línea de investigación",
    ruta: `${GENERALES} › Líneas de investigación`,
    titulo: "nombre",
    minimo: ["nombre", "objeto"],
    campos: [
      texto("nombre", "Nombre de la línea", "Usa el mismo nombre que tiene en tu grupo."),
      largo("objeto", "Objeto o dominio"),
      { clave: "activa", etiqueta: "¿Sigue activa?", tipo: "si_no" },
    ],
  },
];

/** Lo que CvLAC marca con asterisco y lo que conviene, según el checklist de cada categoría. */
function reglaDe(t: TipoPropio): { obligatorios: readonly string[]; recomendados: readonly string[] } {
  switch (t.clase) {
    case "publicacion":
      return REGLAS_PUBLICACION[t.variante as keyof typeof REGLAS_PUBLICACION];
    case "formacion":
      return REGLAS_FORMACION[t.variante as keyof typeof REGLAS_FORMACION];
    case "experiencia":
      return REGLA_EXPERIENCIA;
    case "proyecto":
      return REGLA_PROYECTO;
    case "idioma":
      return REGLA_IDIOMA;
    case "linea":
      return { obligatorios: ["nombre", "objeto"], recomendados: [] };
  }
}

export const TIPOS_PROPIOS: readonly TipoPropio[] = SIN_CVLAC.map((t) => {
  const { obligatorios, recomendados } = reglaDe(t);
  // El año y el mes se escriben juntos en `fecha`.
  const con = (l: readonly string[], c: string) => l.includes(c) || (c === "fecha" && l.includes("mes"));
  return {
    ...t,
    campos: t.campos.map((c): Campo =>
      con(obligatorios, c.clave) || t.minimo.includes(c.clave) ? { ...c, cvlac: "obligatorio" } : con(recomendados, c.clave) ? { ...c, cvlac: "recomendado" } : c,
    ),
  };
});

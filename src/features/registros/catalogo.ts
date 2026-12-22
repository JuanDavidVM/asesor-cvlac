import { tipoProducto, TIPOS_PRODUCTO, type Campo, type Familia as FamiliaCvlac } from "@/features/productos/catalogo";
import { TIPOS_PROPIOS, type Clase } from "@/features/registros/propios";

/**
 * Catálogo de tipos de registro, tal como lo ven las pantallas. Módulo puro.
 *
 * No declara tipos: junta los que tienen tabla propia (`propios.ts`) con el
 * catálogo de productos (`features/productos/catalogo`). Un tipo nuevo se añade
 * allí y aparece solo en agregar, registros, CvLAC, guía, Excel y asistente.
 *
 * Aquí todo valor es texto, que es lo que escribe un formulario. La conversión
 * hacia y desde las tablas vive en `conversion.ts`.
 */
export type { Clase };

export type TipoCampo = "texto" | "mes" | "fecha" | "opcion" | "largo" | "lista" | "varios" | "numero";

export interface CampoCatalogo {
  clave: string;
  etiqueta: string;
  tipo: TipoCampo;
  /** CvLAC lo marca con asterisco: sin él, el registro queda pendiente. */
  requerido: boolean;
  /** Sin este dato no se puede guardar en Trayecta. */
  minimo: boolean;
  recomendado: boolean;
  ayuda?: string;
  ancho?: boolean;
  /** Valores permitidos en `opcion` y `varios`, como se leen en pantalla. */
  opciones?: readonly string[];
  /** Valores que se proponen al escribir; se admite cualquier otro. */
  sugerencias?: readonly string[];
  /** Ni lo exige CvLAC ni hace falta para guardar. */
  extra: boolean;
  /** Solo aplica si otro campo tiene ese valor. */
  cuando?: { campo: string; valor: string };
  /** Se fija al crear y ya no cambia. */
  fijo?: boolean;
  /** El campo original del catálogo, para convertir y validar. */
  origen: Campo | null;
}

export type ClaveFamilia = "gnc" | "dti" | "asc" | "frh" | "per";

export interface TipoRegistro {
  clave: string;
  clase: Clase;
  /** El valor que distingue el tipo dentro de su tabla. */
  variante?: string;
  familia: ClaveFamilia;
  nombre: string;
  descripcion: string;
  rutaCvlac: string;
  campos: CampoCatalogo[];
  campoTitulo: string;
  /** Si conviene adjuntar un soporte. No impide llevarlo a CvLAC. */
  requiereSoporte: boolean;
  /** Documentos que CvLAC pide para este tipo. */
  soportes: readonly string[];
  /** Tipo del registro que lo contiene, como el evento de una ponencia. */
  dentroDe?: string;
  nota?: string;
}

export interface Familia {
  clave: ClaveFamilia;
  nombre: string;
  descripcion: string;
}

export const FAMILIAS: readonly Familia[] = [
  { clave: "gnc", nombre: "Nuevo conocimiento", descripcion: "Artículos, libros y capítulos de investigación, patentes, variedades y obras de investigación-creación." },
  { clave: "dti", nombre: "Desarrollo tecnológico", descripcion: "Software, prototipos, diseños, innovaciones, normas y consultorías." },
  { clave: "asc", nombre: "Apropiación social", descripcion: "Eventos, talleres, divulgación, trabajo con comunidades, ediciones y redes." },
  { clave: "frh", nombre: "Formación", descripcion: "Trabajos de grado que diriges, proyectos y cursos que dictas." },
  { clave: "per", nombre: "Tu perfil CvLAC", descripcion: "Formación, experiencia, idiomas, líneas, reconocimientos y evaluaciones." },
];

const FAMILIA_DE: Record<FamiliaCvlac, ClaveFamilia> = {
  bibliografica: "asc",
  circulacion: "asc",
  divulgacion: "asc",
  tecnica: "dti",
  apropiacion: "asc",
  creacion: "gnc",
  formacion: "frh",
  evaluacion: "per",
  otros: "per",
};
/** Los que MinCiencias cuenta en otra familia que su menú de CvLAC. */
const FAMILIA_PROPIA: Record<string, ClaveFamilia> = {
  otro_articulo: "gnc",
  otro_capitulo: "gnc",
  nota_cientifica: "gnc",
  traduccion_filologica: "gnc",
  libro_creacion: "gnc",
  variedad_vegetal: "gnc",
  nueva_raza: "gnc",
  poblacion_mejorada: "gnc",
  consultoria: "dti",
  informe_tecnico: "dti",
  secuencia_genetica: "dti",
  taller_creacion: "asc",
  evento_artistico: "asc",
  empresa_creativa: "dti",
  articulo: "gnc",
  libro: "gnc",
  capitulo_libro: "gnc",
  investigacion: "asc",
  proyecto: "frh",
};

/** Una frase para reconocerlo, y con qué otras palabras lo nombra la gente. */
const DESCRIPCION: Record<string, string> = {
  articulo: "En revista científica",
  libro: "Resultado de investigación",
  capitulo_libro: "En libro de investigación",
  investigacion: "Informe final de un proyecto",
  proyecto: "En curso o terminado",
  formacion_academica: "Pregrado y posgrados",
  formacion_complementaria: "Cursos y diplomados",
  experiencia: "Cargos y vinculaciones",
  idioma: "Lees, escribes, hablas y entiendes",
  linea_investigacion: "Conecta tus productos con tu grupo",
  boletin_divulgativo: "De un grupo, programa o institución",
  libro_creacion: "Resultado de investigación-creación",
  libro_divulgacion: "Para público general",
  libro_formacion: "Texto para enseñar",
  manual_guia: "Cartillas, manuales y guías",
  otra_publicacion_divulgativa: "Prólogos, reseñas y similares",
  otro_articulo: "Reseñas, cartas y artículos cortos",
  otro_capitulo: "En un libro que no es de investigación",
  traduccion: "De un artículo, un libro u otro texto",
  nota_cientifica: "Avance breve en revista",
  traduccion_filologica: "Edición crítica de fuentes",
  evento_cientifico: "Congreso, seminario, taller o foro",
  evento_presentacion: "Ponencia, conferencia o comunicación",
  evento_poster: "Presentado en un evento",
  evento_capitulo_memoria: "En las memorias de un evento",
  consultoria: "Para una entidad",
  documento_trabajo: "Working paper o policy brief",
  edicion: "Editaste una revista o un libro",
  informe_tecnico: "Entregado a una entidad",
  secuencia_genetica: "Registrada en una base de datos",
  red_conocimiento: "Participas de forma activa",
  desarrollo_web: "Sitio web con contenido de divulgación",
  contenido_audiovisual: "Video, documental o serie",
  contenido_grafico: "Infografía, cómic o ilustración",
  contenido_sonoro: "Podcast, radio o audio",
  contenido_transmedia: "Una historia en varios medios",
  publicacion_no_especializada: "Revista o cartilla para público general",
  carta_mapa: "Cartografía resultado de investigación",
  concepto_tecnico: "Pedido por una institución",
  diseno_industrial: "Forma o apariencia de un producto",
  empresa_base_tecnologica: "Spin-off o start-up",
  circuito_integrado: "Esquema de trazado",
  innovacion_procesos: "Un proceso o servicio mejorado",
  innovacion_gestion: "En la organización de una empresa",
  nueva_raza: "Animal, con registro del ICA",
  poblacion_mejorada: "De raza pecuaria",
  variedad_vegetal: "Con registro o en trámite",
  registro_cientifico: "Especie o ejemplar en una base de datos",
  planta_piloto: "Prueba un proceso a escala",
  producto_nutraceutico: "Con registro del Invima",
  producto_tecnologico: "El que no cabe en los demás",
  prototipo: "Industrial o de servicio",
  norma_regulacion: "Con acto administrativo",
  protocolo_vigilancia: "Emitido por una entidad de salud",
  reglamento_tecnico: "De obligatorio cumplimiento",
  signo_distintivo: "Marca o nombre comercial",
  software: "Con o sin registro",
  demas_trabajos: "Trabajo técnico sin otra categoría",
  pasc_cadenas_productivas: "Con empresas o productores",
  pasc_interes_social: "Con una comunidad",
  pasc_politica_publica: "Para una norma o política",
  pasc_centro_ciencia: "Con un museo o centro de ciencia",
  empresa_creativa: "Industria creativa y cultural",
  evento_artistico: "Festival, exposición o muestra",
  obra_producto: "Artes, arquitectura y diseño",
  licencia_obra: "De una obra tuya",
  taller_creacion: "Residencia o laboratorio",
  trabajo_dirigido: "Tesis y trabajos de grado que diriges",
  curso_corta_duracion: "Dictado por ti",
  asesoria_ondas: "Acompañas grupos escolares",
  jurado_trabajo_grado: "Evaluaste una tesis o trabajo",
  par_evaluador: "De artículos, libros o proyectos",
  comite_evaluacion: "Hiciste parte del comité",
  estancia_posdoctoral: "Después del doctorado",
  reconocimiento: "Premios y distinciones",
};

const SI_NO = ["Sí", "No"] as const;

function aCampo(c: Campo, minimo: readonly string[], titulo: string): CampoCatalogo {
  const requerido = c.cvlac === "obligatorio";
  const base = {
    clave: c.clave,
    etiqueta: c.etiqueta,
    requerido,
    minimo: minimo.includes(c.clave),
    recomendado: c.cvlac === "recomendado",
    extra: !requerido && !minimo.includes(c.clave),
    origen: c,
    ...(c.ayuda ? { ayuda: c.ayuda } : {}),
    ...(c.cuando ? { cuando: c.cuando } : {}),
    ...(c.clave === titulo ? { ancho: true } : {}),
  };
  switch (c.tipo) {
    case "texto_largo":
      return { ...base, tipo: "largo", ancho: true };
    case "lista":
      return { ...base, tipo: "opcion", opciones: c.opciones.map((o) => o.nombre) };
    case "varios":
      return { ...base, tipo: "varios", ancho: true, opciones: c.opciones.map((o) => o.nombre) };
    case "si_no":
      return { ...base, tipo: "opcion", opciones: SI_NO };
    case "lista_abierta":
      return { ...base, tipo: "texto", ...(c.sugerencias ? { sugerencias: c.sugerencias } : {}) };
    case "anio_mes":
      return { ...base, tipo: "mes" };
    case "fecha":
      return { ...base, tipo: "fecha" };
    case "numero":
      return { ...base, tipo: "numero" };
    case "personas":
    case "textos":
      return { ...base, tipo: "lista", ancho: true, ...(c.ayuda ? {} : { ayuda: "Uno por línea." }) };
    default:
      return { ...base, tipo: "texto" };
  }
}

/** Campo con el que se elige o se crea el registro que contiene a otro. */
export const CAMPO_PADRE = "dentro";

const PROPIOS: TipoRegistro[] = TIPOS_PROPIOS.map((t) => ({
  clave: t.clave,
  clase: t.clase,
  ...(t.variante ? { variante: t.variante } : {}),
  familia: FAMILIA_PROPIA[t.clave] ?? "per",
  nombre: t.nombre,
  descripcion: DESCRIPCION[t.clave] ?? "",
  rutaCvlac: t.ruta,
  campos: t.campos.map((c) => aCampo(c, t.minimo, t.titulo)),
  campoTitulo: t.titulo,
  requiereSoporte: t.clase !== "idioma" && t.clase !== "linea",
  soportes: [],
}));

const partes = (ruta: string) => ruta.split("›").map((p) => p.trim());

const PRODUCTOS: TipoRegistro[] = TIPOS_PRODUCTO.map((t) => {
  const titulo: CampoCatalogo = { clave: "titulo", etiqueta: t.titulo.etiqueta, tipo: "texto", requerido: true, minimo: true, recomendado: false, extra: false, ancho: true, origen: null };
  const padre = t.dentroDe ? tipoProducto(t.dentroDe) : undefined;
  const dentro: CampoCatalogo[] = padre
    ? [{ clave: CAMPO_PADRE, etiqueta: padre.nombre, tipo: "texto", requerido: true, minimo: true, recomendado: false, extra: false, ancho: true, fijo: true, origen: null, ayuda: "Escribe su nombre. Si ya lo registraste, elígelo; si no, se crea." }]
    : [];
  return {
    clave: t.clave,
    clase: "producto" as const,
    variante: t.clave,
    familia: FAMILIA_PROPIA[t.clave] ?? FAMILIA_DE[t.familia],
    nombre: NOMBRE_PROPIO(t.clave) ?? t.nombre,
    descripcion: DESCRIPCION[t.clave] ?? "",
    // Lo que va dentro de otro se encuentra entrando primero a ese otro.
    rutaCvlac: padre ? [...partes(padre.ruta).slice(0, 2), ...partes(t.ruta).slice(1)].join(" › ") : t.ruta,
    campos: [titulo, ...dentro, ...t.campos.map((c) => aCampo(c, [], "titulo"))],
    campoTitulo: "titulo",
    requiereSoporte: true,
    soportes: t.soportes ?? [],
    ...(t.dentroDe ? { dentroDe: t.dentroDe } : {}),
    ...(t.nota ? { nota: t.nota } : {}),
  };
});

/** La gente la llama ponencia; CvLAC, presentación de trabajo. */
function NOMBRE_PROPIO(clave: string): string | undefined {
  return clave === "evento_presentacion" ? "Ponencia en evento" : undefined;
}

const ORDEN = ["articulo", "libro", "capitulo_libro", "software", "prototipo", "evento_presentacion", "evento_cientifico", "evento_poster", "trabajo_dirigido", "proyecto", "formacion_academica", "formacion_complementaria", "experiencia", "idioma", "linea_investigacion", "reconocimiento"];
const lugar = (t: TipoRegistro) => (ORDEN.includes(t.clave) ? ORDEN.indexOf(t.clave) : ORDEN.length);

/** Todos los tipos; los más usados van primero. */
export const TIPOS: readonly TipoRegistro[] = [...PROPIOS, ...PRODUCTOS].sort((a, b) => lugar(a) - lugar(b));

const POR_CLAVE = new Map(TIPOS.map((t) => [t.clave, t]));

export function tipoPorClave(clave: string): TipoRegistro | undefined {
  return POR_CLAVE.get(clave);
}

export function familiaPorClave(clave: string): Familia | undefined {
  return FAMILIAS.find((f) => f.clave === clave);
}

/** Los campos que aplican con lo que ya se escribió (ver `cuando`). */
export function camposVigentes(t: TipoRegistro, valores: Record<string, string>): CampoCatalogo[] {
  return t.campos.filter((c) => {
    if (!c.cuando) return true;
    const manda = t.campos.find((x) => x.clave === c.cuando!.campo)?.origen;
    const nombre = manda?.tipo === "lista" ? manda.opciones.find((o) => o.valor === c.cuando!.valor)?.nombre : c.cuando.valor;
    return Boolean(nombre) && valores[c.cuando.campo] === nombre;
  });
}

/** `AAAA-MM`, mes del 01 al 12. */
export const PATRON_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const PATRON_ANIO_MES = /^(19|20)\d{2}(-(0[1-9]|1[0-2]))?$/;
const PATRON_DIA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Los valores de un campo de lista, uno por línea. */
export const enLista = (valor: string): string[] => valor.split(/\r?\n/).map((v) => v.trim()).filter(Boolean);

/** Un valor como se lee en una sola línea. */
export function legible(campo: CampoCatalogo, valor: string): string {
  return campo.tipo === "lista" || campo.tipo === "varios" ? enLista(valor).join("; ") : valor;
}

/**
 * Problema de formato de un valor ya escrito, o `null` si está bien. Es una
 * ayuda mientras se escribe: la validación que manda es la del servidor.
 */
export function problemaDeFormato(campo: CampoCatalogo, valor: string): string | null {
  if (!valor) return null;
  if (campo.tipo === "mes" && !PATRON_ANIO_MES.test(valor)) return "Escribe el año y el mes, como 2025-08.";
  if (campo.tipo === "fecha") {
    const d = PATRON_DIA.test(valor) ? new Date(`${valor}T00:00:00Z`) : null;
    if (!d || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== valor) return "La fecha no es válida.";
  }
  if (campo.tipo === "opcion" && !campo.opciones?.includes(valor)) return "Elige una de las opciones.";
  if (campo.tipo === "numero" && !/^\d+$/.test(valor)) return "Escribe solo el número.";
  switch (campo.origen?.tipo) {
    case "issn":
      return /^\d{4}-\d{3}[\dXx]$/.test(valor) ? null : "El ISSN tiene la forma 1234-567X.";
    case "isbn":
      return /^(\d{9}[\dXx]|\d{13})$/.test(valor.replace(/[ -]/g, "")) ? null : "El ISBN tiene 10 o 13 dígitos.";
    case "doi":
      return /^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)?10\.\d{4,9}\/\S+$/i.test(valor) ? null : "El DOI empieza por 10. y lleva una barra.";
    case "url":
      return /^https?:\/\/\S+$/i.test(valor) ? null : "El enlace empieza por https://.";
    default:
      return null;
  }
}

export type Estado = "pendiente" | "preparado" | "reportado" | "actualizar";

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  pendiente: "Pendiente",
  preparado: "Preparado",
  reportado: "Reportado",
  actualizar: "Actualizar",
};

export interface Faltante {
  clave: string;
  etiqueta: string;
}

/** Clave con la que las pantallas nombran el soporte. */
export const SOPORTE = "_soporte";

/** Si conviene pedir el soporte: el tipo lo lleva y aún no hay ninguno. */
export function esperaSoporte(r: { tipo: string; evidencias: number }): boolean {
  return r.evidencias === 0 && Boolean(tipoPorClave(r.tipo)?.requiereSoporte);
}

/** Código corto y estable de un registro, p. ej. `CV-3F0A`. Sale de su id: no se guarda. */
export function codigoRegistro(id: string): string {
  return `CV-${id.replaceAll("-", "").slice(0, 4).toUpperCase()}`;
}

/** Totales y avance para el resumen del investigador. */
export function resumir(estados: readonly Estado[]) {
  const cuenta = (e: Estado) => estados.filter((x) => x === e).length;
  const total = estados.length;
  const reportados = cuenta("reportado");
  const preparados = cuenta("preparado");
  return {
    total,
    pendientes: cuenta("pendiente"),
    preparados,
    reportados,
    actualizar: cuenta("actualizar"),
    /** Porcentaje listo o ya en CvLAC. */
    avance: total ? Math.round(((reportados + preparados) / total) * 100) : 0,
  };
}

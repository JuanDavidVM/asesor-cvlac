/**
 * Catálogo de tipos de registro de la trayectoria.
 *
 * Módulo puro: lo usan el servidor (validación y estado) y el navegador
 * (formularios, checklist y copiado). Es la única fuente de verdad sobre qué
 * campos tiene cada tipo y cuáles exige CvLAC.
 *
 * Las cuatro familias de producto siguen la tipología de MinCiencias. La quinta
 * agrupa lo que CvLAC pide del perfil aunque no sea producto. Las rutas de menú
 * de CvLAC (`rutaCvlac`) son aproximadas: hay que verificarlas contra CvLAC real.
 */

export type TipoCampo = "texto" | "mes";

export interface CampoCatalogo {
  clave: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido: boolean;
  /** Texto de ayuda que se muestra junto al campo. */
  ayuda?: string;
  /** Ocupa toda la fila en el formulario. */
  ancho?: boolean;
}

export interface TipoRegistro {
  clave: string;
  familia: ClaveFamilia;
  nombre: string;
  descripcion: string;
  rutaCvlac: string;
  campos: CampoCatalogo[];
  /** Campo cuyo valor es el título del registro. */
  campoTitulo: string;
  /** Si CvLAC o la convocatoria piden un soporte adjunto. */
  requiereSoporte: boolean;
}

export type ClaveFamilia = "gnc" | "dti" | "asc" | "frh" | "per";

export interface Familia {
  clave: ClaveFamilia;
  nombre: string;
  descripcion: string;
}

export const FAMILIAS: readonly Familia[] = [
  {
    clave: "gnc",
    nombre: "Nuevo conocimiento",
    descripcion:
      "Productos que generan conocimiento nuevo y verificable: artículos, libros y capítulos de investigación, patentes, variedades y obras de investigación-creación.",
  },
  {
    clave: "dti",
    nombre: "Desarrollo tecnológico",
    descripcion:
      "Resultados que se usan o se transfieren: software, prototipos, diseños, productos empresariales, normas y consultorías.",
  },
  {
    clave: "asc",
    nombre: "Apropiación social",
    descripcion:
      "Productos que llevan el conocimiento a la sociedad: eventos, talleres, participación ciudadana, contenidos e informes.",
  },
  {
    clave: "frh",
    nombre: "Formación",
    descripcion:
      "Lo que formas en otros: tesis y trabajos de grado dirigidos, proyectos de investigación y apoyo a programas o cursos.",
  },
  {
    clave: "per",
    nombre: "Tu perfil CvLAC",
    descripcion:
      "No son productos, pero CvLAC y las convocatorias también los piden: formación, experiencia, idiomas, reconocimientos y evaluaciones.",
  },
];

const FECHA_FUTURA = "La fecha no puede ser posterior a hoy.";

function t(clave: string, etiqueta: string, requerido = true, extra: Partial<CampoCatalogo> = {}): CampoCatalogo {
  return { clave, etiqueta, tipo: "texto", requerido, ...extra };
}

function m(clave: string, etiqueta: string, requerido = true, ayuda?: string): CampoCatalogo {
  return { clave, etiqueta, tipo: "mes", requerido, ayuda };
}

const AYUDA_ISSN = "Formato 0000-0000. Está en la portada o en el sitio de la revista.";
const AYUDA_ISBN = "Formato 978-… Lo encuentras en la página legal del libro.";
const AYUDA_DOI = "Lo encuentras en la página del artículo. Si no tiene, escribe «No aplica».";

function tipo(
  clave: string,
  familia: ClaveFamilia,
  nombre: string,
  descripcion: string,
  rutaCvlac: string,
  campos: CampoCatalogo[],
  opciones: { titulo?: string; soporte?: boolean } = {},
): TipoRegistro {
  const campoTitulo = opciones.titulo ?? campos.find((c) => c.ancho)?.clave ?? campos[0]!.clave;
  return { clave, familia, nombre, descripcion, rutaCvlac, campos, campoTitulo, requiereSoporte: opciones.soporte ?? true };
}

export const TIPOS: readonly TipoRegistro[] = [
  // Nuevo conocimiento
  tipo("art", "gnc", "Artículo de investigación", "En revista científica", "Producción bibliográfica › Artículos", [
    t("titulo", "Título del artículo", true, { ancho: true }),
    t("revista", "Revista"),
    t("issn", "ISSN", true, { ayuda: AYUDA_ISSN }),
    t("doi", "DOI", true, { ayuda: AYUDA_DOI }),
    m("fecha", "Fecha de publicación"),
    t("autores", "Autores, en orden"),
  ]),
  tipo("lib", "gnc", "Libro de investigación", "Resultado de investigación", "Producción bibliográfica › Libros", [
    t("titulo", "Título del libro", true, { ancho: true }),
    t("editorial", "Editorial"),
    t("isbn", "ISBN", true, { ayuda: AYUDA_ISBN }),
    m("fecha", "Fecha de publicación"),
    t("autores", "Autores"),
    t("ciudad", "Ciudad de edición", false),
  ]),
  tipo("cap", "gnc", "Capítulo de libro", "En libro de investigación", "Producción bibliográfica › Capítulos", [
    t("titulo", "Título del capítulo", true, { ancho: true }),
    t("libro", "Libro que lo contiene"),
    t("editorial", "Editorial"),
    t("isbn", "ISBN", true, { ayuda: AYUDA_ISBN }),
    m("fecha", "Fecha"),
    t("autores", "Autores"),
  ]),
  tipo("pat", "gnc", "Patente o modelo de utilidad", "Solicitada o concedida", "Producción técnica › Patentes", [
    t("titulo", "Título de la invención", true, { ancho: true }),
    t("numero", "Número de solicitud o registro"),
    t("oficina", "Oficina o país"),
    m("fecha", "Fecha"),
    t("titular", "Titular"),
  ]),
  tipo("var", "gnc", "Variedad vegetal o animal", "Con registro", "Producción técnica › Variedades", [
    t("nombre", "Nombre de la variedad", true, { ancho: true }),
    t("especie", "Especie"),
    t("registro", "Registro o certificado"),
    m("fecha", "Fecha"),
  ]),
  tipo("obra", "gnc", "Obra de investigación-creación", "Artes, arquitectura y diseño", "Producción en artes", [
    t("titulo", "Nombre de la obra", true, { ancho: true }),
    t("tipo", "Tipo de obra"),
    t("espacio", "Espacio o evento de circulación"),
    m("fecha", "Fecha"),
  ]),
  // Desarrollo tecnológico
  tipo("soft", "dti", "Software", "Con o sin registro", "Producción técnica › Softwares", [
    t("nombre", "Nombre del software", true, { ancho: true }),
    t("registro", "Registro de derechos de autor", false),
    t("institucion", "Institución"),
    m("fecha", "Fecha"),
    t("url", "Repositorio o sitio", false),
    t("descripcion", "Para qué sirve", true, { ancho: true }),
  ], { titulo: "nombre" }),
  tipo("tec", "dti", "Prototipo, diseño o planta piloto", "Certificado o validado", "Producción técnica › Productos tecnológicos", [
    t("nombre", "Nombre del producto", true, { ancho: true }),
    t("tipo", "Tipo (prototipo, diseño, planta piloto…)"),
    t("institucion", "Institución"),
    m("fecha", "Fecha"),
  ]),
  tipo("emp", "dti", "Producto empresarial", "Spin-off, secreto, innovación", "Producción técnica › Empresariales", [
    t("nombre", "Nombre", true, { ancho: true }),
    t("tipo", "Tipo (spin-off, secreto empresarial, innovación…)"),
    t("entidad", "Empresa o entidad"),
    m("fecha", "Fecha"),
  ]),
  tipo("norma", "dti", "Norma o regulación", "Con soporte del acto", "Producción técnica › Regulaciones y normas", [
    t("titulo", "Nombre de la norma o regulación", true, { ancho: true }),
    t("entidad", "Entidad que la expide"),
    m("fecha", "Fecha"),
    t("acto", "Acto administrativo", false),
  ]),
  tipo("cons", "dti", "Consultoría o concepto técnico", "Para una entidad", "Producción técnica › Consultorías", [
    t("titulo", "Nombre de la consultoría o concepto", true, { ancho: true }),
    t("entidad", "Entidad beneficiaria"),
    m("fecha", "Fecha"),
    t("contrato", "Contrato o soporte", false),
  ]),
  // Apropiación social
  tipo("pon", "asc", "Ponencia en evento", "Circulación de conocimiento", "Apropiación social › Eventos científicos", [
    t("titulo", "Título de la ponencia", true, { ancho: true }),
    t("evento", "Evento"),
    t("ciudad", "Ciudad"),
    m("fecha", "Fecha"),
    t("participacion", "Tipo de participación"),
  ]),
  tipo("taller", "asc", "Taller, foro o feria", "Estrategia de apropiación", "Apropiación social › según tipología", [
    t("nombre", "Nombre de la actividad", true, { ancho: true }),
    t("tipo", "Tipo (taller, foro, feria…)"),
    t("ciudad", "Ciudad"),
    m("fecha", "Fecha"),
    t("participantes", "Participantes", false),
  ]),
  tipo("part", "asc", "Participación ciudadana", "Con una comunidad", "Apropiación social › Participación ciudadana", [
    t("nombre", "Nombre del proceso", true, { ancho: true }),
    t("comunidad", "Comunidad participante"),
    m("fecha", "Fecha de inicio"),
    t("proyecto", "Proyecto asociado", false),
  ]),
  tipo("dig", "asc", "Contenido de divulgación", "Digital, impreso o audiovisual", "Apropiación social › Comunicación social", [
    t("titulo", "Título del contenido", true, { ancho: true }),
    t("medio", "Medio o plataforma"),
    t("url", "Enlace"),
    m("fecha", "Fecha"),
  ]),
  tipo("inf", "asc", "Informe final de investigación", "Entregado a una entidad", "Apropiación social › Informes", [
    t("titulo", "Título del informe", true, { ancho: true }),
    t("entidad", "Entidad que lo recibe"),
    t("proyecto", "Proyecto"),
    m("fecha", "Fecha"),
  ]),
  tipo("red", "asc", "Red de conocimiento", "Participación activa", "Redes de conocimiento", [
    t("nombre", "Nombre de la red", true, { ancho: true }),
    t("rol", "Tu rol"),
    m("inicio", "Fecha de inicio"),
  ]),
  // Formación de recurso humano
  tipo("tes", "frh", "Tesis o trabajo de grado dirigido", "Doctorado, maestría o pregrado", "Formación de recurso humano › Trabajos dirigidos", [
    t("titulo", "Título del trabajo", true, { ancho: true }),
    t("estudiante", "Estudiante"),
    t("programa", "Programa"),
    t("institucion", "Institución"),
    m("fecha", "Fecha de sustentación"),
    t("rol", "Tu rol (director, codirector)"),
  ]),
  tipo("proy", "frh", "Proyecto de investigación", "Planificado, en curso o terminado", "Proyectos", [
    t("nombre", "Nombre del proyecto", true, { ancho: true }),
    t("linea", "Línea de investigación"),
    t("rol", "Tu rol en el proyecto", true, { ayuda: "CvLAC usa opciones como investigador principal, coinvestigador o asistente." }),
    m("inicio", "Fecha de inicio"),
    m("cierre", "Fecha de cierre", false, "Si sigue en curso, déjalo vacío: no cuenta como faltante."),
  ]),
  tipo("curso", "frh", "Apoyo a programa o curso", "Creación de programas o cursos", "Formación de recurso humano › Programas", [
    t("nombre", "Nombre del programa o curso", true, { ancho: true }),
    t("institucion", "Institución"),
    t("rol", "Tu aporte"),
    m("fecha", "Fecha"),
  ]),
  // Perfil CvLAC
  tipo("fa", "per", "Formación académica", "Pregrado y posgrados", "Formación académica", [
    t("programa", "Programa", true, { ancho: true }),
    t("nivel", "Nivel (pregrado, maestría…)"),
    t("institucion", "Institución"),
    m("inicio", "Fecha de inicio"),
    m("grado", "Fecha de grado", false, "Si sigue en curso, déjalo vacío."),
  ]),
  tipo("fc", "per", "Formación complementaria", "Cursos y diplomados", "Formación complementaria", [
    t("nombre", "Nombre del curso", true, { ancho: true }),
    t("institucion", "Institución"),
    t("horas", "Horas", false),
    m("fecha", "Fecha"),
  ]),
  tipo("exp", "per", "Experiencia profesional", "Cargos y vinculaciones", "Experiencia profesional", [
    t("cargo", "Cargo", true, { ancho: true }),
    t("institucion", "Institución"),
    t("dedicacion", "Dedicación", false),
    m("inicio", "Fecha de inicio"),
    m("fin", "Fecha de fin", false, "Si es tu cargo actual, déjalo vacío."),
  ]),
  tipo("idi", "per", "Idioma", "Nivel de habla, lectura y escritura", "Datos generales › Idiomas", [
    t("idioma", "Idioma", true, { ancho: true }),
    t("habla", "Habla"),
    t("lee", "Lee"),
    t("escribe", "Escribe"),
  ], { soporte: false }),
  tipo("rec", "per", "Reconocimiento o premio", "Distinciones recibidas", "Reconocimientos", [
    t("nombre", "Nombre del premio o distinción", true, { ancho: true }),
    t("entidad", "Entidad que lo otorga"),
    m("fecha", "Fecha"),
  ]),
  tipo("jur", "per", "Jurado o par evaluador", "Evaluaciones realizadas", "Jurados y evaluaciones", [
    t("titulo", "Qué evaluaste", true, { ancho: true }),
    t("tipo", "Tipo (jurado, par evaluador)"),
    t("entidad", "Entidad o programa"),
    m("fecha", "Fecha"),
  ]),
];

const POR_CLAVE = new Map(TIPOS.map((tp) => [tp.clave, tp]));

export function tipoPorClave(clave: string): TipoRegistro | undefined {
  return POR_CLAVE.get(clave);
}

export function familiaPorClave(clave: string): Familia | undefined {
  return FAMILIAS.find((f) => f.clave === clave);
}

export const CLAVES_TIPO = TIPOS.map((tp) => tp.clave) as [string, ...string[]];

/** `AAAA-MM`, mes del 01 al 12. */
export const PATRON_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const PATRON_ISSN = /^\d{4}-\d{3}[\dXx]$/;

/** Mes actual en formato `AAAA-MM`. Se inyecta para poder probarlo. */
export function mesActual(hoy: Date = new Date()): string {
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Problema de formato de un valor ya escrito, o `null` si está bien.
 * Un valor vacío nunca es problema de formato: es un faltante.
 */
export function problemaDeFormato(campo: CampoCatalogo, valor: string, hoy: Date = new Date()): string | null {
  if (!valor) return null;
  if (campo.tipo === "mes") {
    if (!PATRON_MES.test(valor)) return "Usa el formato año-mes, por ejemplo 2025-08.";
    if (valor > mesActual(hoy)) return FECHA_FUTURA;
  }
  if (campo.clave === "issn" && !PATRON_ISSN.test(valor)) return "El ISSN tiene el formato 0000-0000.";
  return null;
}

export type Estado = "pendiente" | "preparado" | "reportado" | "actualizar";

export const ETIQUETA_ESTADO: Record<Estado, string> = {
  pendiente: "Pendiente",
  preparado: "Preparado",
  reportado: "Reportado",
  actualizar: "Actualizar",
};

export interface EntradaEstado {
  tipo: string;
  campos: Record<string, string>;
  evidencias: number;
  reportadoEn: Date | null;
  cambiadoTrasReporte: boolean;
}

export interface Faltante {
  clave: string;
  etiqueta: string;
}

/** Lo que le falta a un registro para quedar listo para CvLAC. */
export function faltantes(entrada: Pick<EntradaEstado, "tipo" | "campos" | "evidencias">, hoy: Date = new Date()): Faltante[] {
  const tp = tipoPorClave(entrada.tipo);
  if (!tp) return [];
  const salida: Faltante[] = tp.campos
    .filter((c) => {
      const valor = (entrada.campos[c.clave] ?? "").trim();
      return (c.requerido && !valor) || problemaDeFormato(c, valor, hoy) !== null;
    })
    .map((c) => ({ clave: c.clave, etiqueta: c.etiqueta }));
  if (tp.requiereSoporte && entrada.evidencias === 0) salida.push({ clave: "_soporte", etiqueta: "Soporte adjunto" });
  return salida;
}

/**
 * Ciclo de vida: pendiente → preparado → reportado → actualizar.
 *
 * `actualizar` aparece cuando el registro cambió después de marcarlo como
 * reportado: CvLAC todavía muestra la versión anterior.
 */
export function calcularEstado(entrada: EntradaEstado, hoy: Date = new Date()): Estado {
  if (entrada.reportadoEn) return entrada.cambiadoTrasReporte ? "actualizar" : "reportado";
  return faltantes(entrada, hoy).length === 0 ? "preparado" : "pendiente";
}

/** Año del registro: el del primer campo de fecha que tenga valor. */
export function anioDe(tipoClave: string, campos: Record<string, string>): number | null {
  const tp = tipoPorClave(tipoClave);
  if (!tp) return null;
  for (const c of tp.campos) {
    const valor = campos[c.clave];
    if (c.tipo === "mes" && valor && PATRON_MES.test(valor)) return Number(valor.slice(0, 4));
  }
  return null;
}

/** Código visible del registro, p. ej. `CV-0007`. */
export function codigoRegistro(numero: number): string {
  return `CV-${String(numero).padStart(4, "0")}`;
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

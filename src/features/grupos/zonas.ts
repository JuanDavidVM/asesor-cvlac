/**
 * Zonas de producción de un grupo. Módulo puro. Juntan las secciones de GrupLAC
 * con los tipos de registro de Trayecta, para comparar un grupo con los demás y
 * decirle a cada persona qué suyo ayuda.
 */
export interface Zona {
  clave: string;
  nombre: string;
  /** Comienzo del título de cada sección en GrupLAC, sin tildes y en minúscula. */
  secciones: readonly string[];
  /** Tipos de registro que cuentan aquí. */
  tipos: readonly string[];
  /** El que se ofrece al agregar. */
  agregar: { tipo: string; nombre: string };
}

export const ZONAS: readonly Zona[] = [
  { clave: "articulos", nombre: "Artículos de investigación", secciones: ["articulos publicados"], tipos: ["articulo"], agregar: { tipo: "articulo", nombre: "un artículo" } },
  { clave: "libros", nombre: "Libros y capítulos", secciones: ["libros publicados", "capitulos de libro publicados"], tipos: ["libro", "capitulo_libro"], agregar: { tipo: "capitulo_libro", nombre: "un capítulo" } },
  {
    clave: "tecnologia",
    nombre: "Software y tecnología",
    secciones: ["softwares", "prototipos", "disenos industriales", "esquemas de trazados", "innovaciones", "nuevas variedades", "poblaciones mejoradas", "nuevos registros", "plantas piloto", "productos nutraceuticos", "otros productos tecnologicos", "regulaciones", "protocolos de vigilancia", "reglamentos", "guias de practica", "signos distintivos", "empresas de base", "conceptos tecnicos", "cartas, mapas"],
    tipos: ["software", "prototipo", "carta_mapa", "concepto_tecnico", "diseno_industrial", "empresa_base_tecnologica", "circuito_integrado", "innovacion_procesos", "innovacion_gestion", "registro_cientifico", "planta_piloto", "producto_nutraceutico", "producto_tecnologico", "norma_regulacion", "protocolo_vigilancia", "reglamento_tecnico", "signo_distintivo"],
    agregar: { tipo: "software", nombre: "un software" },
  },
  {
    clave: "apropiacion",
    nombre: "Apropiación social y divulgación",
    secciones: ["libros de divulgacion", "libros de formacion", "manuales y guias", "otra publicacion divulgativa", "publicaciones editoriales no", "producciones de contenido", "divulgacion publica", "desarrollo web", "proceso", "productos de apropiacion", "generacion de contenido", "generaciones de contenido", "estrategias", "espacios de participacion", "participacion ciudadana"],
    tipos: ["libro_divulgacion", "libro_formacion", "manual_guia", "otra_publicacion_divulgativa", "boletin_divulgativo", "publicacion_no_especializada", "desarrollo_web", "contenido_audiovisual", "contenido_grafico", "contenido_sonoro", "contenido_transmedia", "pasc_cadenas_productivas", "pasc_interes_social", "pasc_politica_publica", "pasc_centro_ciencia"],
    agregar: { tipo: "pasc_interes_social", nombre: "un trabajo con una comunidad" },
  },
  {
    clave: "circulacion",
    nombre: "Eventos y circulación",
    secciones: ["eventos cientificos", "ediciones", "informes de investigacion", "redes de conocimiento", "documentos de trabajo", "consultorias", "informes tecnicos"],
    tipos: ["evento_cientifico", "evento_presentacion", "evento_poster", "evento_capitulo_memoria", "edicion", "investigacion", "red_conocimiento", "documento_trabajo", "consultoria", "informe_tecnico"],
    agregar: { tipo: "evento_presentacion", nombre: "una ponencia" },
  },
  { clave: "formacion", nombre: "Formación de estudiantes", secciones: ["trabajos dirigidos", "curso de corta duracion", "asesorias al programa ondas"], tipos: ["trabajo_dirigido", "curso_corta_duracion", "asesoria_ondas"], agregar: { tipo: "trabajo_dirigido", nombre: "una tesis dirigida" } },
  { clave: "proyectos", nombre: "Proyectos", secciones: ["proyectos"], tipos: ["proyecto"], agregar: { tipo: "proyecto", nombre: "un proyecto" } },
];
export const zonaDeTipo = (tipo: string) => ZONAS.find((z) => z.tipos.includes(tipo));

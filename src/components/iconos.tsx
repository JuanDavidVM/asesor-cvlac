import type { SVGProps } from "react";

/**
 * Iconos de Trayecta: trazo de 1.6 sobre una rejilla de 24.
 *
 * Un registro se reconoce por su dibujo y no por su color: `DE_TIPO` dice cuál
 * le toca a cada tipo del catálogo.
 */
const TRAZOS = {
  // Nuevo conocimiento
  art: "M6 3h9l4 4v14H6zM14.5 3v4.5H19M9 12h7M9 15.5h7M9 8.5h2.5",
  lib: "M12 6.5C10 5 7 4.5 4 5v13.5c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V5c-3-.5-6 0-8 1.5zM12 6.5V20",
  cap: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M14 4v6l-2-1.5L10 10V4",
  pat: "M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3zM9.8 19h4.4M10.6 21.5h2.8",
  var: "M12 21v-9M12 12C12 8 9 5.5 4.5 5.5 4.5 10 7.5 12 12 12zM12 15c0-3.5 2.6-5.5 7.5-5.5C19.5 13.5 16.5 15 12 15z",
  obra: "M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.8 2-1.7 0-1.5-1.2-1.7-1.2-2.9 0-.9.8-1.5 1.9-1.5H17c2 0 3.5-1.5 3.5-3.5 0-4.2-3.8-7.4-8.5-7.4zM7.8 12h.01M9.5 8.2h.01M14.2 7.7h.01",
  // Desarrollo tecnológico
  soft: "M8.5 8 4.5 12l4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13",
  tec: "M12 3 4.5 7v10l7.5 4 7.5-4V7zM4.5 7l7.5 4 7.5-4M12 11v10",
  emp: "M4 20.5h16M6 20.5V4.5h8v16M14 9.5h4v11M9 8h2M9 11.5h2M9 15h2",
  norma: "M12 4v16.5M7.5 20.5h9M5 7.5h14M5 7.5l-2.5 6h5zM19 7.5l-2.5 6h5zM12 4l-7 3.5M12 4l7 3.5",
  cons: "M4 5h16v11h-9l-4.5 4v-4H4zM8 9h8M8 12h5",
  // Apropiación social
  pon: "M12 3.5a3 3 0 0 0-3 3V11a3 3 0 0 0 6 0V6.5a3 3 0 0 0-3-3zM6 10.5V11a6 6 0 0 0 12 0v-.5M12 17v3.5M8.5 20.5h7",
  taller: "M8.5 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11.5a2.5 2.5 0 1 0 0-5M3 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16.5 14.2c2.5.2 4.5 2 4.5 4.8",
  apr: "M7 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 11.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 19a4.5 4.5 0 0 1 9 0M12.5 19a4.5 4.5 0 0 1 9 0",
  libd: "M5 4h13v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h5",
  edi: "M4 5h10M4 9.5h7M4 14h5M11 19l1-4 7-7 3 3-7 7z",
  mapa: "M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5zM9 4v13.5M15 6.5V20",
  regc: "M12 4c4 0 7 1.2 7 2.8S16 9.5 12 9.5 5 8.300 5 6.800 8 4 12 4zM5 6.800v5c0 1.500 3 2.700 7 2.700s7-1.200 7-2.700v-5M5 11.800v5c0 1.500 3 2.700 7 2.700s7-1.200 7-2.700v-5",
  corto: "M12 20.500a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v4.500l3 2M9.500 2.500h5",
  ondas: "M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0",
  linea: "M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 17h5a3 3 0 0 0 3-3v-1a4 4 0 0 1 2.500-4",
  chispa: "M12 3.500l1.900 5.100 5.100 1.900-5.100 1.900L12 17.500l-1.900-5.100L5 10.500l5.100-1.900zM18.500 16v4M16.500 18h4",
  llave: "M8.500 15.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 10.500h9M18 10.500v3.500M15 10.500v2.500",
  correo: "M3.500 6h17v12.500h-17zM4 6.500l8 6.500 8-6.500",
  ventana: "M3.500 5h17v14h-17zM3.500 9h17M12 13h6v4h-6z",
  marcador: "M7 3.500h10v17l-5-4-5 4z",
  persona: "M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c0-4 3.400-6 7.500-6s7.500 2 7.500 6",
  part: "M12 20.5S4 16 4 9.8A4.3 4.3 0 0 1 12 7.5a4.3 4.3 0 0 1 8 2.3C20 16 12 20.5 12 20.5z",
  dig: "M3.5 5h17v12h-17zM10.5 8.5v5l4-2.5zM8.5 20.5h7",
  inf: "M6 3h12v18H6zM9 16.5v-3M12 16.5v-6M15 16.5V8",
  red: "M12 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM5.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM10.8 7.7 6.7 15.8M13.2 7.7l4.1 8.1M8 18h8",
  // Formación
  tes: "M2.5 9.5 12 5l9.5 4.5L12 14zM6.5 11.5v5c1.5 1.5 3.3 2.2 5.5 2.2s4-.7 5.5-2.2v-5M21.5 9.5V15",
  proy: "M9.5 3.5h5M10.5 3.5v6L5 18.8a1.2 1.2 0 0 0 1 1.7h12a1.2 1.2 0 0 0 1-1.7L13.5 9.5v-6M7.8 14.5h8.4",
  curso: "M3.5 4.5h17v11h-17zM8 20.5l4-5 4 5M7.5 8.5h9M7.5 11.5h5",
  // Perfil
  fa: "M12 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM8.5 13.5 7 21l5-2.5L17 21l-1.5-7.5M10 9l1.5 1.5L14.5 7.5",
  fc: "M6 3.5h12v17l-6-3.5-6 3.5zM9.5 8h5M9.5 11h5",
  exp: "M3.5 8h17v11.5h-17zM9 8V5h6v3M3.5 13h17M12 12v2.5",
  idi: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM3.5 12h17M12 3.5c2.3 2.3 3.5 5.2 3.5 8.5s-1.2 6.2-3.5 8.5c-2.3-2.3-3.5-5.2-3.5-8.5S9.7 5.8 12 3.5z",
  rec: "M8 4h8v5a4 4 0 0 1-8 0zM8 5.5H4.5V7A3.5 3.5 0 0 0 8 10.5M16 5.5h3.5V7a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20.5h7M10 20.5V17h4v3.5",
  jur: "M4 5.5h10M4 10h7M4 14.5h5M12.5 16.5l2.5 2.5 5.5-6",
  // Familias
  gnc: "M12 3v3M4.5 6 6.5 8M19.5 6l-2 2M12 9a4.5 4.5 0 0 0-2.5 8.2V20h5v-2.8A4.5 4.5 0 0 0 12 9z",
  dti: "M8 8h8v8H8zM10.5 4v4M13.5 4v4M10.5 16v4M13.5 16v4M4 10.5h4M4 13.5h4M16 10.5h4M16 13.5h4",
  asc: "M4 10v4h3.5L15 18.5v-13L7.5 10zM18 9c1 .8 1.5 1.8 1.5 3s-.5 2.2-1.5 3",
  frh: "M2.5 9.5 12 5l9.5 4.5L12 14zM6.5 11.5v5c1.5 1.5 3.3 2.2 5.5 2.2s4-.7 5.5-2.2v-5",
  per: "M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-3.9 3.3-6.5 7.5-6.5s7.5 2.6 7.5 6.5",
  // Interfaz
  inicio: "M4 11 12 4l8 7v9h-5.5v-5.5h-5V20H4z",
  registros: "M4 6h16M4 12h16M4 18h10",
  cvlac: "M4 5h9v9H4zM16 10h4v9h-9v-2",
  mas: "M12 5v14M5 12h14",
  buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
  ayuda: "M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM9.7 9.5a2.4 2.4 0 0 1 4.7.6c0 1.6-2.4 1.9-2.4 3.5M12 16.7h.01",
  filtrar: "M4 7h16M7 12h10M10 17h4",
  cerrar: "M6 6l12 12M18 6 6 18",
  volver: "M14.5 5.5 8 12l6.5 6.5",
  seguir: "M9.5 5.5 16 12l-6.5 6.5",
  listo: "M5 12.5l4.5 4.5L19 7.5",
  calendario: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V7M15.5 3.5V7",
  archivo: "M6 3h8.5L19 7.5V21H6zM14 3v5h5",
  imagen: "M4 5h16v14H4zM4 16l4.5-4.5L13 16l2.5-2.5L20 18M15 9.5h.01",
  subir: "M12 16V5M7.5 9 12 4.5 16.5 9M4.5 16v4h15v-4",
  bajar: "M12 4.5v11M7.5 11.5 12 16l4.5-4.5M4.5 16v4h15v-4",
  copiar: "M8.5 8.5H20V20H8.5zM15.5 8.5V4H4v11.5h4.5",
  borrar: "M4.5 7h15M9 7V4h6v3M6.5 7l1 13.5h9l1-13.5M10 11v5.5M14 11v5.5",
  editar: "M4 20h4L19.5 8.5l-4-4L4 16zM13 7l4 4",
  grupo: "M9 11a3.300 3.300 0 1 0 0-6.600A3.300 3.300 0 0 0 9 11zM2.500 19.500c0-3.500 2.900-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.800a3.300 3.300 0 0 1 0 6M18.300 14.500c2 .8 3.200 2.500 3.200 5",
  excel: "M4 4h16v16H4zM4 9.5h16M4 14.5h16M10 4v16",
  puntos: "M6 12h.01M12 12h.01M18 12h.01",
  salir: "M14 4H5v16h9M10 12h10M16.5 8l4 4-4 4",
  publicar: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M9 8.5h.01",
  abrir: "M9 5H5v14h14v-4M13 5h6v6M19 5l-8 8",
  tocar: "M9 11V5.5a1.5 1.5 0 0 1 3 0V10l5 1c1.2.3 2 1.2 2 2.5 0 3.5-1.5 7-5.5 7-3 0-4.2-1.3-5.5-3.5L5.5 13.5c-.8-1.3.9-2.7 2-1.5z",
  reproducir: "M8 5l11 7-11 7z",
  pausa: "M8.5 5v14M15.5 5v14",
} as const;

/** El dibujo de cada tipo de registro. Los parecidos comparten dibujo. */
const DE_TIPO: Record<string, keyof typeof TRAZOS> = {
  articulo: "art", otro_articulo: "art", nota_cientifica: "art",
  libro: "lib", libro_creacion: "lib", traduccion_filologica: "lib",
  capitulo_libro: "cap", otro_capitulo: "cap", evento_capitulo_memoria: "cap",
  libro_divulgacion: "libd", libro_formacion: "libd", manual_guia: "libd", boletin_divulgativo: "libd", otra_publicacion_divulgativa: "libd", publicacion_no_especializada: "libd", traduccion: "idi",
  investigacion: "inf", informe_tecnico: "inf", documento_trabajo: "inf",
  proyecto: "proy", planta_piloto: "proy",
  formacion_academica: "fa", formacion_complementaria: "fc", estancia_posdoctoral: "fa",
  experiencia: "exp", idioma: "idi", linea_investigacion: "linea",
  evento_cientifico: "taller", taller_creacion: "taller", evento_artistico: "taller",
  evento_presentacion: "pon", evento_poster: "imagen",
  consultoria: "cons", concepto_tecnico: "cons", edicion: "edi", red_conocimiento: "red",
  secuencia_genetica: "regc", registro_cientifico: "regc",
  desarrollo_web: "ventana", contenido_audiovisual: "dig", contenido_grafico: "imagen", contenido_sonoro: "ondas", contenido_transmedia: "dig",
  carta_mapa: "mapa", software: "soft", prototipo: "tec", diseno_industrial: "tec", circuito_integrado: "dti", producto_tecnologico: "tec", demas_trabajos: "tec", producto_nutraceutico: "proy",
  innovacion_procesos: "gnc", innovacion_gestion: "gnc", empresa_base_tecnologica: "emp", empresa_creativa: "emp", signo_distintivo: "marcador",
  nueva_raza: "var", poblacion_mejorada: "var", variedad_vegetal: "var",
  norma_regulacion: "norma", reglamento_tecnico: "norma", protocolo_vigilancia: "norma", licencia_obra: "norma",
  pasc_cadenas_productivas: "apr", pasc_interes_social: "part", pasc_politica_publica: "apr", pasc_centro_ciencia: "apr",
  obra_producto: "obra", trabajo_dirigido: "tes", curso_corta_duracion: "corto", asesoria_ondas: "ondas",
  jurado_trabajo_grado: "jur", par_evaluador: "jur", comite_evaluacion: "jur", reconocimiento: "rec",
};

export type NombreIcono = keyof typeof TRAZOS;

export function esIcono(nombre: string): nombre is NombreIcono {
  return nombre in TRAZOS || nombre in DE_TIPO;
}

export function Icono({ nombre, tamano = 20, ...resto }: { nombre: string; tamano?: number } & SVGProps<SVGSVGElement>) {
  const puntos = nombre === "puntos";
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={puntos ? 2.6 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...resto}
    >
      <path d={TRAZOS[(DE_TIPO[nombre] ?? nombre) as NombreIcono] ?? TRAZOS.archivo} />
    </svg>
  );
}

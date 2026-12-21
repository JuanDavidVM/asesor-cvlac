import { PROYECTO_OBLIGATORIO } from "./circulacion";
import { AYUDA_BUSCADOR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Divulgación pública de la ciencia (etapa 5.4). Referencia:
 * docs/referencia-cvlac.md, «Divulgación pública de la ciencia».
 *
 * Los seis formularios comparten cabecera (fecha, ciudad, medio de
 * verificación), listas, proyecto y textos largos de 4000 caracteres; cambian
 * el orden y algunos campos propios. Ninguno anuncia secciones tras guardar.
 */
const DIVULGACION = "Divulgación pública de la ciencia";
const CONTENIDO_DIGITAL = `${DIVULGACION} › Producciones de contenido digital`;

const ALIANZA = "Certificación de alianza estratégica para la producción y/o circulación del contenido";

const NOTA =
  "Público objetivo, género, ruta de circulación y otras listas de este formulario no se han visto completas en CvLAC: escríbelas como aparecen allí. CvLAC pide todos los textos largos, de hasta 4000 caracteres.";

/** Fecha, ciudad y medio de verificación: lo primero de los seis formularios. */
const CABECERA: readonly Campo[] = [
  { clave: "fecha", etiqueta: "Fecha de presentación", tipo: "anio_mes", cvlac: "obligatorio", ayuda: "Año y mes: CvLAC pide los dos." },
  { clave: "ciudad", etiqueta: "Ciudad", tipo: "texto", max: 300, cvlac: "obligatorio", ayuda: AYUDA_BUSCADOR },
  { clave: "medioVerificacion", etiqueta: "Medio de verificación", tipo: "texto", max: 500, cvlac: "obligatorio" },
];

const abierta = (clave: string, etiqueta: string, sugerencias?: readonly string[]): Campo => ({
  clave,
  etiqueta,
  tipo: "lista_abierta",
  cvlac: "obligatorio",
  ...(sugerencias ? { sugerencias } : {}),
});
const cerrada = (opciones: readonly [string, string][]): Campo => ({
  clave: "clase",
  etiqueta: "Tipo",
  tipo: "lista",
  cvlac: "obligatorio",
  opciones: opciones.map(([valor, nombre]) => ({ valor, nombre })),
});

const PUBLICO: Campo = {
  clave: "publicoObjetivo",
  etiqueta: "Público objetivo",
  tipo: "textos",
  max: 10,
  largo: 200,
  cvlac: "obligatorio",
  ayuda: "Uno por línea, como los nombra la lista de CvLAC.",
};
const GENERO = abierta("generoLiterario", "Género literario");
const DURACION = abierta("duracion", "Duración");
const RUTA = abierta("rutaCirculacion", "Ruta de circulación propuesta");
const ENFOQUE: Campo = {
  clave: "enfoqueDiferencial",
  etiqueta: "Enfoque diferencial",
  tipo: "si_no",
  ayuda: "Si el producto cuenta con enfoque diferencial.",
};

const largo = (clave: string, etiqueta: string): Campo => ({ clave, etiqueta, tipo: "texto_largo", max: 4000, cvlac: "obligatorio" });
const T = {
  publico: largo("descripcionPublico", "Descripción del público objetivo"),
  formato: largo("conceptualizacionFormato", "Conceptualización del formato"),
  genero: largo("descripcionGenero", "Descripción del género en el que se enmarca"),
  transmedia: largo("componenteTransmedia", "Componente transmediático"),
  integracion: largo("integracionUsuario", "¿Cómo se integra el usuario dentro de la experiencia?"),
  wireframe: largo("wireframe", "Wireframe o esquema de página o plano de pantalla"),
  lineamientos: largo("lineamientos", "Lineamientos conceptuales"),
  referentes: largo("referentes", "Referentes creativos"),
  tecnicas: largo("caracteristicasTecnicas", "Características técnicas"),
  narrativa: largo("estructuraNarrativa", "Estructura narrativa"),
};
/** Los siete textos que piden casi todos, en el orden de CvLAC. */
const TEXTOS = [T.publico, T.formato, T.genero, T.lineamientos, T.referentes, T.tecnicas, T.narrativa];

/** Un formulario de divulgación: `listas` va entre la cabecera y el proyecto. */
const divulgacion = (
  clave: string,
  nombre: string,
  ruta: string,
  listas: readonly Campo[],
  textos: readonly Campo[] = TEXTOS,
  soportes: readonly string[] = [ALIANZA],
): TipoProducto => ({
  clave,
  nombre,
  familia: "divulgacion",
  ruta,
  titulo: { etiqueta: "Nombre del producto" },
  fecha: "fecha",
  campos: [...CABECERA, ...listas, PROYECTO_OBLIGATORIO, ...textos],
  soportes,
  nota: NOTA,
});

export const TIPOS_DIVULGACION: readonly TipoProducto[] = [
  divulgacion(
    "desarrollo_web",
    "Desarrollo web",
    `${DIVULGACION} › Desarrollos web`,
    [
      PUBLICO,
      GENERO,
      abierta("clase", "Tipo", ["Página web o blog", "Micrositio", "Aplicativo móvil", "Estrategia de redes sociales"]),
      abierta("componenteDigital", "Componente digital"),
      RUTA,
      ENFOQUE,
    ],
    [T.publico, T.formato, T.genero, T.integracion, T.wireframe, T.lineamientos, T.referentes, T.tecnicas, T.narrativa],
    [ALIANZA, "Wireframe o esquema de página o plano de pantalla"],
  ),
  divulgacion("contenido_audiovisual", "Contenido digital audiovisual", `${CONTENIDO_DIGITAL} › Audiovisual`, [
    DURACION,
    PUBLICO,
    GENERO,
    cerrada([
      ["capsulas_video", "Cápsulas de video"],
      ["video", "Video"],
    ]),
    ENFOQUE,
    RUTA,
  ]),
  divulgacion("contenido_grafico", "Contenido digital de recursos gráficos", `${CONTENIDO_DIGITAL} › Recursos gráficos`, [
    cerrada([
      ["infografia", "Infografía"],
      ["videografia", "Videografía"],
    ]),
    PUBLICO,
    GENERO,
    RUTA,
    ENFOQUE,
  ]),
  divulgacion("contenido_sonoro", "Contenido digital sonoro", `${CONTENIDO_DIGITAL} › Sonoro`, [
    DURACION,
    PUBLICO,
    GENERO,
    cerrada([
      ["podcast", "Podcast"],
      ["capsulas_radiales", "Cápsulas radiales"],
      ["programa_radial", "Programa radial"],
    ]),
    RUTA,
    ENFOQUE,
  ]),
  divulgacion(
    "contenido_transmedia",
    "Estrategia o contenido transmedia",
    `${DIVULGACION} › Producción de estrategias y contenidos transmedia`,
    [PUBLICO, GENERO, RUTA, ENFOQUE],
    [T.publico, T.formato, T.genero, T.transmedia, T.lineamientos, T.referentes, T.integracion, T.tecnicas, T.narrativa],
  ),
  divulgacion("publicacion_no_especializada", "Publicación editorial no especializada", `${DIVULGACION} › Publicaciones editoriales no especializadas`, [
    PUBLICO,
    GENERO,
    abierta("clase", "Tipo"),
    RUTA,
    ENFOQUE,
  ]),
];

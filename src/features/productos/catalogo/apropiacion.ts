import { anioMes, buscador, PROYECTO_OBLIGATORIO } from "./comunes";
import type { Campo, TipoProducto } from "./definiciones";

/**
 * Apropiación social del conocimiento: los cuatro procesos PASC (etapa 5.6).
 * Referencia: docs/referencia-cvlac.md, «Apropiación social del conocimiento».
 *
 * Comparten fecha, medio de verificación, licencia, tipo de formato, proyecto,
 * objetivos, metodología y resultados; cambian uno o dos campos propios y la
 * certificación que se adjunta. Ninguno anuncia secciones tras guardar.
 */
const PASC = "Proceso de apropiación social del conocimiento (PASC)";

/** Las casillas de «Tipo de formato», en el orden de CvLAC. */
const FORMATOS: readonly [string, string][] = [
  ["xml", "XML marked-up text (.xml)"],
  ["rtf", "Rich Text Format (.rtf)"],
  ["tif", "TIFF 6.0 uncompressed (.tif)"],
  ["aif", "Audio Interchange File Format (.aif)"],
  ["mp4", "MPEG-4 (.mp4)"],
  ["odt", "OpenDocument Text (.odt)"],
  ["kml", "Keyhole Mark-up Language (.kml)"],
  ["mp3", "MPEG-1 Audio Layer 3 (.mp3)"],
  ["wav", "Waveform Audio Format (.wav)"],
  ["avchd", "AVCHD video (.avchd)"],
  ["flac", "Free Lossless Audio Codec (.flac)"],
  ["xls", "MS Excel (.xls/.xlsx)"],
  ["accdb", "MS Access (.accdb)"],
  ["dbf", "dBase (.dbf)"],
  ["ods", "OpenDocument Spreadsheet (.ods)"],
  ["pdf_ua", "PDF/UA"],
  ["pdf_a", "PDF/A"],
  ["pdf", "PDF (.pdf)"],
  ["html", "XHTML o HTML (.xhtml, .html)"],
  ["txt", "Texto plano (.txt)"],
  ["jpeg", "JPEG (.jpeg, .jpg, .jp2)"],
  ["gif", "GIF (.gif)"],
  ["raw", "RAW image format (.raw)"],
  ["psd", "Photoshop (.psd)"],
  ["bmp", "BMP (.bmp)"],
  ["png", "PNG (.png)"],
  ["mdb", "ESRI Geodatabase (.mdb)"],
  ["mif", "MapInfo Interchange Format (.mif)"],
  ["ai", "Adobe Illustrator (.ai)"],
  ["cad", "CAD data (.dxf o .svg)"],
  ["nudist", "NUD*IST"],
  ["nvivo", "NVivo"],
  ["atlas_ti", "ATLAS.ti"],
  ["ogg", "OGG video (.ogv, .ogg)"],
  ["mj2", "Motion JPEG 2000 (.mj2)"],
];

const FECHA = anioMes("fecha", "Fecha de presentación", true);
const MEDIO: Campo = { clave: "medioVerificacion", etiqueta: "Medio de verificación", tipo: "texto", max: 500, cvlac: "obligatorio" };
const LICENCIA: Campo = {
  clave: "licencia",
  etiqueta: "Licencia Creative Commons u Open Data Commons del contenido",
  tipo: "lista_abierta",
  cvlac: "obligatorio",
  ayuda: "Escríbela como aparece en la lista de CvLAC.",
};
const FORMATO: Campo = {
  clave: "formatos",
  etiqueta: "Tipo de formato",
  tipo: "varios",
  cvlac: "obligatorio",
  opciones: FORMATOS.map(([valor, nombre]) => ({ valor, nombre })),
};

const largo = (clave: string, etiqueta: string, max: number): Campo => ({ clave, etiqueta, tipo: "texto_largo", max, cvlac: "obligatorio" });
/** Objetivos, metodología y resultados, más los textos propios del proceso. */
const textos = (propios: readonly [string, string][], max = 4000): Campo[] =>
  [
    ["objetivos", "Objetivos"],
    ["metodologia", "Metodología"],
    ["resultados", "Resultados obtenidos"],
    ...propios,
  ].map(([clave, etiqueta]) => largo(clave!, etiqueta!, max));

const NOTA = "CvLAC no muestra las opciones de licencia ni de las demás listas: escríbelas como aparecen allí.";

const pasc = (
  clave: string,
  nombre: string,
  ruta: string,
  campos: readonly Campo[],
  soporte: string,
  nota = NOTA,
): TipoProducto => ({
  clave,
  nombre,
  familia: "apropiacion",
  ruta: `${PASC} › ${ruta}`,
  titulo: { etiqueta: "Nombre del proceso" },
  fecha: "fecha",
  campos,
  soportes: [soporte],
  nota,
});

export const TIPOS_APROPIACION: readonly TipoProducto[] = [
  pasc(
    "pasc_cadenas_productivas",
    "Fortalecimiento de cadenas productivas",
    "Fortalecimiento de cadenas productivas",
    [
      FECHA,
      MEDIO,
      {
        clave: "tipoEmpresas",
        etiqueta: "Tipo de empresas donde se desarrolla el proceso",
        tipo: "lista_abierta",
        cvlac: "obligatorio",
      },
      LICENCIA,
      FORMATO,
      PROYECTO_OBLIGATORIO,
      ...textos(
        [
          ["descripcionFortalecimiento", "Descripción del fortalecimiento de la práctica productiva y cadena productiva"],
          ["variableProductividad", "Descripción de la variable de productividad que se afectó positivamente"],
        ],
        3980,
      ),
    ],
    "Certificación emitida por la agremiación sobre su vinculación al proyecto de investigación",
    `${NOTA} En este proceso los textos largos admiten hasta 3980 caracteres.`,
  ),
  pasc(
    "pasc_interes_social",
    "Fortalecimiento o solución de asuntos de interés social",
    "Fortalecimiento o solución de asuntos de interés social",
    [
      FECHA,
      MEDIO,
      LICENCIA,
      FORMATO,
      PROYECTO_OBLIGATORIO,
      ...textos([["descripcionPractica", "Descripción del fortalecimiento, la solución o el mejoramiento de la práctica social"]]),
    ],
    "Certificación emitida por la comunidad u organización pública o privada que avala el proyecto",
    `En CvLAC aquí se registran los procesos con semilleros de investigación y demás estrategias pedagógicas. ${NOTA}`,
  ),
  pasc(
    "pasc_politica_publica",
    "Insumos de política pública y normatividad",
    "Generación de insumos de política pública y normatividad",
    [
      FECHA,
      MEDIO,
      LICENCIA,
      {
        clave: "nivelAplicacion",
        etiqueta: "Documento o acto normativo con aplicación a nivel",
        tipo: "lista_abierta",
        cvlac: "obligatorio",
      },
      FORMATO,
      PROYECTO_OBLIGATORIO,
      ...textos([
        ["descripcionInsumo", "Descripción del insumo para el diseño, justificación o modificación del instrumento de política pública o normatividad"],
      ]),
    ],
    "Certificación emitida por la entidad que adopta o usa el documento",
  ),
  pasc(
    "pasc_centro_ciencia",
    "Trabajo conjunto con un centro de ciencia",
    "Trabajo conjunto entre un centro de ciencia y un grupo de investigación",
    [
      FECHA,
      buscador("centroCiencia", "Nombre del centro de ciencia participante", "obligatorio"),
      MEDIO,
      LICENCIA,
      FORMATO,
      PROYECTO_OBLIGATORIO,
      ...textos([
        ["estrategias", "Estrategias pedagógicas, educomunicativas, artísticas, culturales o comunicativas desarrolladas durante la investigación"],
      ]),
    ],
    "Certificación del centro de ciencia de su participación en el proyecto y de la participación del grupo de investigación",
  ),
];

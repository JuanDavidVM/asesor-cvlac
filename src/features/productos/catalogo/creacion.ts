import { buscador, COMUNIDADES, PROYECTO_OBLIGATORIO } from "./comunes";
import { CAMPOS_DESPUES_DE_GUARDAR, type Campo, type TipoProducto } from "./definiciones";

/**
 * Investigación + creación (etapa 5.7). Referencia: docs/referencia-cvlac.md,
 * «Investigación + creación».
 *
 * Casi todas sus listas (disciplina, rol, ámbito, distinción, mecanismo de
 * selección, tipo de espacio) no se vieron abiertas: van como `lista_abierta`
 * y el formulario lo advierte.
 */
const [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS] = CAMPOS_DESPUES_DE_GUARDAR as [Campo, Campo, Campo, Campo];

const CREACION = "Productos de investigación + Creación";
const NOTA = "CvLAC no muestra las opciones de sus listas (disciplina, ámbito, distinción…): escríbelas como aparecen allí.";

const abierta = (clave: string, etiqueta: string, cvlac?: "obligatorio", ayuda?: string): Campo => ({
  clave,
  etiqueta,
  tipo: "lista_abierta",
  ...(cvlac ? { cvlac } : {}),
  ...(ayuda ? { ayuda } : {}),
});
const DISCIPLINA = abierta("disciplina", "Disciplina o ámbito de origen", "obligatorio", "CvLAC la elige de su lista de áreas de conocimiento.");
const AMBITO = abierta("ambito", "Ámbito", "obligatorio");
const DISTINCION = abierta("distincion", "Distinción obtenida", "obligatorio");
const MECANISMO = abierta("mecanismoSeleccion", "Mecanismo de selección", "obligatorio");
const DESCRIPCION: Campo = { clave: "descripcion", etiqueta: "Descripción del evento", tipo: "texto_largo", max: 4000 };
const INICIO: Campo = { clave: "fechaInicio", etiqueta: "Fecha de inicio", tipo: "fecha", cvlac: "obligatorio" };
const FIN: Campo = { clave: "fechaFin", etiqueta: "Fecha de fin", tipo: "fecha", despuesDe: "fechaInicio" };

/** Lo que CvLAC pide tras guardar un evento artístico o un taller. */
const PARTICIPANTES: Campo[] = [
  { clave: "investigadores", etiqueta: "Investigadores participantes", tipo: "personas", ayuda: "«Apellidos, Nombres». CvLAC los pide después de guardar." },
  COMUNIDADES,
  { clave: "instituciones", etiqueta: "Instituciones participantes", tipo: "textos", max: 10, largo: 300 },
];

/** Los datos de la obra, que comparten «Obra o producto» y «Registro de acuerdo de licencia». */
const OBRA: Campo[] = [
  {
    clave: "naturaleza",
    etiqueta: "Naturaleza de la obra",
    tipo: "lista",
    opciones: [
      { valor: "permanente", nombre: "Permanente" },
      { valor: "procesual", nombre: "Procesual" },
      { valor: "efimera", nombre: "Efímera" },
    ],
    ayuda: "Según el anexo 3 del documento conceptual de MinCiencias. En CvLAC no se ha visto dónde se elige.",
  },
  DISCIPLINA,
  { clave: "fechaCreacion", etiqueta: "Fecha de creación (año y mes)", tipo: "anio_mes", cvlac: "obligatorio" },
  { clave: "tecnica", etiqueta: "Técnica o formato", tipo: "texto", max: 300 },
  { ...PROYECTO_OBLIGATORIO, etiqueta: "Título del proyecto o investigación" },
];

export const TIPOS_CREACION: readonly TipoProducto[] = [
  {
    clave: "empresa_creativa",
    nombre: "Empresa creativa y cultural",
    familia: "creacion",
    ruta: `${CREACION} › Empresas creativas y culturales`,
    titulo: { etiqueta: "Nombre de la empresa creativa y cultural" },
    fecha: "fechaRegistro",
    campos: [
      { clave: "nit", etiqueta: "NIT o código de registro", tipo: "texto", max: 50, cvlac: "obligatorio" },
      { clave: "fechaRegistro", etiqueta: "Fecha de registro ante la cámara de comercio", tipo: "fecha", cvlac: "obligatorio" },
      DISCIPLINA,
      { clave: "productosEnMercado", etiqueta: "Tiene productos en el mercado", tipo: "si_no" },
      COAUTORES,
      PALABRAS,
      AREAS,
      RECONOCIMIENTOS,
    ],
    soportes: ["Certificación de cámara de comercio", "Certificación institucional que describe el campo creativo de la empresa"],
    nota: NOTA,
  },
  {
    clave: "evento_artistico",
    nombre: "Evento artístico",
    familia: "creacion",
    ruta: `${CREACION} › Eventos artísticos`,
    titulo: { etiqueta: "Nombre del evento" },
    fecha: "fechaInicio",
    campos: [INICIO, FIN, abierta("rol", "Rol", "obligatorio"), DESCRIPCION, ...PARTICIPANTES],
    nota: NOTA,
  },
  {
    clave: "obra_producto",
    nombre: "Obra o producto",
    familia: "creacion",
    ruta: `${CREACION} › Obras o productos`,
    titulo: { etiqueta: "Nombre de la obra" },
    fecha: "fechaCreacion",
    campos: [
      ...OBRA,
      { clave: "espacioEvento", etiqueta: "Nombre del espacio o evento de valoración", tipo: "texto", max: 300, cvlac: "obligatorio" },
      abierta("tipoEspacio", "Tipo del espacio o evento", "obligatorio"),
      buscador("entidadConvocante1", "Entidad convocante 1", "obligatorio"),
      buscador("entidadConvocante2", "Entidad convocante 2"),
      { clave: "fechaPresentacion", etiqueta: "Fecha de presentación", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "anioEspacio", etiqueta: "Año de creación del espacio o evento", tipo: "numero", min: 1800, max: 2100, cvlac: "obligatorio" },
      AMBITO,
      DISTINCION,
      MECANISMO,
      { clave: "url", etiqueta: "Dirección web", tipo: "url" },
    ],
    soportes: ["Documento soporte o catálogo publicado por la instancia de valoración"],
    nota: NOTA,
  },
  {
    clave: "licencia_obra",
    nombre: "Registro de acuerdo de licencia",
    familia: "creacion",
    ruta: `${CREACION} › Registro de acuerdo de licencia`,
    titulo: { etiqueta: "Nombre de la obra" },
    fecha: "fechaCreacion",
    campos: [
      ...OBRA,
      buscador("institucionLicencia", "Institución u organización que tiene la licencia", "obligatorio"),
      { clave: "fechaOtorgamiento", etiqueta: "Fecha de otorgamiento de la licencia", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "registroDnda", etiqueta: "Número de registro de la Dirección Nacional de Derechos de Autor", tipo: "texto", max: 100, cvlac: "obligatorio" },
      buscador("ciudad", "Ciudad", "obligatorio"),
      { clave: "contratoComercializacion", etiqueta: "Cuenta con contrato para la comercialización o explotación", tipo: "si_no" },
    ],
    nota: NOTA,
  },
  {
    clave: "taller_creacion",
    nombre: "Taller, residencia o laboratorio de creación",
    familia: "creacion",
    ruta: `${CREACION} › Talleres de creación`,
    titulo: { etiqueta: "Nombre del evento" },
    fecha: "fechaInicio",
    campos: [
      {
        clave: "clase",
        etiqueta: "Tipo de evento",
        tipo: "lista",
        cvlac: "obligatorio",
        opciones: [
          { valor: "taller", nombre: "Taller" },
          { valor: "residencia", nombre: "Residencia" },
          { valor: "laboratorio", nombre: "Laboratorio" },
        ],
      },
      INICIO,
      FIN,
      AMBITO,
      abierta("rol", "Rol"),
      DISTINCION,
      MECANISMO,
      { clave: "lugar", etiqueta: "Lugar de realización", tipo: "texto", max: 300 },
      DESCRIPCION,
      ...PARTICIPANTES,
    ],
    nota: NOTA,
  },
];

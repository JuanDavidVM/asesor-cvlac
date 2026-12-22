import { anioMes, buscador, DISPONIBILIDAD, IDIOMA, proyecto, PROYECTO_OBLIGATORIO, productoTiene, REGISTRO, SECTORES } from "./comunes";
import { CAMPOS_DESPUES_DE_GUARDAR, type Campo, type Opcion, type TipoProducto } from "./definiciones";

/**
 * Producción técnica y tecnológica (etapa 5.5). Referencia:
 * docs/referencia-cvlac.md, «Producción técnica y tecnológica».
 *
 * Las listas cuyas opciones no se vieron en las capturas van como
 * `lista_abierta`, con la opción por defecto de CvLAC como sugerencia. Lo que
 * CvLAC pide tras guardar se añade solo si el formulario lo anuncia.
 */
const [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS] = CAMPOS_DESPUES_DE_GUARDAR as [Campo, Campo, Campo, Campo];
/** Coautores, palabras clave, áreas y reconocimientos. */
const DESPUES = [COAUTORES, PALABRAS, AREAS, RECONOCIMIENTOS];
/** Lo mismo, con sectores de aplicación. */
const DESPUES_CON_SECTORES = [COAUTORES, PALABRAS, AREAS, SECTORES, RECONOCIMIENTOS];

const TECNICA = "Producción técnica y tecnológica";
const VARIEDAD = `${TECNICA} › Nueva variedad`;
const REGULACION = `${TECNICA} › Regulación, norma, reglamento y legislación`;

const FECHA = anioMes("fecha", "Año y mes");
const CIUDAD = buscador("ciudad", "Ciudad");
const CIUDAD_OBLIGATORIA = buscador("ciudad", "Ciudad", "obligatorio");
const FINANCIADORA = buscador("institucionFinanciadora", "Institución financiadora");
const FINANCIADORA_OBLIGATORIA = buscador("institucionFinanciadora", "Institución financiadora", "obligatorio");
const NOMBRE_COMERCIAL: Campo = { clave: "nombreComercial", etiqueta: "Nombre comercial del producto", tipo: "texto", max: 300 };
const URL: Campo = { clave: "url", etiqueta: "Sitio web", tipo: "url" };
const AMBITO: Campo = { clave: "ambito", etiqueta: "Ámbito", tipo: "lista_abierta", cvlac: "obligatorio" };

const opciones = (pares: readonly [string, string][]): Opcion[] => pares.map(([valor, nombre]) => ({ valor, nombre }));
const clase = (etiqueta: string, pares: readonly [string, string][], cvlac: "obligatorio" | "recomendado" = "recomendado"): Campo => ({
  clave: "clase",
  etiqueta,
  tipo: "lista",
  cvlac,
  opciones: opciones(pares),
});

/** Fecha de solicitud obligatoria (año y mes) y de obtención, que no va antes. */
const SOLICITUD_Y_OBTENCION: Campo[] = [
  anioMes("fechaSolicitud", "Fecha de solicitud", true),
  { clave: "fechaObtencion", etiqueta: "Fecha de obtención", tipo: "anio_mes", despuesDe: "fechaSolicitud" },
];

export const TIPOS_TECNICA: readonly TipoProducto[] = [
  {
    clave: "carta_mapa",
    nombre: "Carta, mapa o similar",
    familia: "tecnica",
    ruta: `${TECNICA} › Carta, mapa o similares`,
    titulo: { etiqueta: "Nombre del producto" },
    fecha: "fecha",
    campos: [
      clase("Tipo o clase", [
        ["aerofotograma", "Aerofotograma"],
        ["carta", "Carta"],
        ["fotograma", "Fotograma"],
        ["mapa", "Mapa"],
        ["otra", "Otra"],
      ]),
      FECHA,
      CIUDAD,
      FINANCIADORA,
      { clave: "tema", etiqueta: "Tema", tipo: "texto", max: 300 },
      productoTiene(),
      ...DESPUES_CON_SECTORES,
    ],
  },
  {
    clave: "concepto_tecnico",
    nombre: "Concepto técnico",
    familia: "tecnica",
    ruta: `${TECNICA} › Conceptos técnicos`,
    titulo: { etiqueta: "Título del concepto" },
    fecha: "fechaEnvio",
    campos: [
      buscador("institucionSolicitante", "Institución solicitante", "obligatorio"),
      CIUDAD_OBLIGATORIA,
      anioMes("fechaSolicitud", "Fecha de solicitud", true),
      { ...anioMes("fechaEnvio", "Fecha de envío", true), despuesDe: "fechaSolicitud" } as Campo,
      { clave: "numeroConsecutivo", etiqueta: "Número consecutivo del concepto", tipo: "texto", max: 100, cvlac: "obligatorio" },
      ...DESPUES_CON_SECTORES,
    ],
    soportes: ["Copia del oficio remisorio con fecha y número consecutivo", "Soporte de la solicitud del concepto"],
  },
  {
    clave: "diseno_industrial",
    nombre: "Diseño industrial",
    familia: "tecnica",
    ruta: `${TECNICA} › Diseños industriales`,
    titulo: { etiqueta: "Nombre del diseño industrial" },
    fecha: "fecha",
    campos: [FECHA, CIUDAD, FINANCIADORA, productoTiene(true), ...REGISTRO],
  },
  {
    clave: "empresa_base_tecnologica",
    nombre: "Empresa de base tecnológica",
    familia: "tecnica",
    ruta: `${TECNICA} › Empresa de base tecnológica`,
    titulo: { etiqueta: "Nombre de la empresa" },
    fecha: "fechaRegistro",
    campos: [
      clase(
        "Tipo de empresa",
        [
          ["start_up", "Start-up"],
          ["spin_off", "Spin-off"],
        ],
        "obligatorio",
      ),
      { clave: "nit", etiqueta: "NIT o código de registro", tipo: "texto", max: 50, cvlac: "obligatorio" },
      { clave: "fechaRegistro", etiqueta: "Fecha de registro ante la cámara de comercio", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "productosEnMercado", etiqueta: "Tiene productos en el mercado", tipo: "si_no" },
      ...DESPUES,
    ],
  },
  {
    clave: "circuito_integrado",
    nombre: "Esquema de trazado de circuito integrado",
    familia: "tecnica",
    ruta: `${TECNICA} › Esquemas de circuitos integrados`,
    titulo: { etiqueta: "Nombre del esquema de circuito integrado" },
    fecha: "fecha",
    campos: [FECHA, CIUDAD, FINANCIADORA, productoTiene(true), ...REGISTRO, ...DESPUES_CON_SECTORES],
  },
  {
    clave: "innovacion_procesos",
    nombre: "Innovación en procesos, procedimientos y servicios",
    familia: "tecnica",
    ruta: `${TECNICA} › Innovación en procesos, procedimientos y servicios`,
    titulo: { etiqueta: "Nombre de la innovación" },
    fecha: "fecha",
    campos: [
      FECHA,
      CIUDAD,
      DISPONIBILIDAD,
      FINANCIADORA,
      { clave: "valorContrato", etiqueta: "Valor del contrato", tipo: "texto", max: 50 },
      productoTiene(),
      COAUTORES,
      PALABRAS,
      AREAS,
    ],
  },
  {
    clave: "innovacion_gestion",
    nombre: "Innovación generada en la gestión empresarial",
    familia: "tecnica",
    ruta: `${TECNICA} › Innovación generada en la gestión empresarial`,
    titulo: { etiqueta: "Nombre de la innovación" },
    fecha: "fecha",
    campos: [
      clase("Tipo de innovación", [
        ["organizacional", "Organizacional"],
        ["empresarial", "Empresarial"],
      ]),
      {
        clave: "tamanoEmpresa",
        etiqueta: "Tamaño de la empresa",
        tipo: "lista",
        opciones: opciones([
          ["mediana_pequena", "Mediana y pequeña"],
          ["grande", "Grande"],
        ]),
      },
      FECHA,
      IDIOMA,
      { clave: "pais", etiqueta: "País", tipo: "lista_abierta", sugerencias: ["Colombia"] },
      CIUDAD,
      DISPONIBILIDAD,
      FINANCIADORA,
      proyecto(),
      productoTiene(),
      ...DESPUES,
    ],
  },
  {
    clave: "nueva_raza",
    nombre: "Nueva raza",
    familia: "tecnica",
    ruta: `${VARIEDAD} › Nuevas razas`,
    titulo: { etiqueta: "Nombre de la nueva raza" },
    fecha: "fechaSolicitud",
    campos: [
      ...SOLICITUD_Y_OBTENCION,
      CIUDAD,
      { clave: "actoIca", etiqueta: "Acto administrativo del ICA", tipo: "texto", max: 200 },
      buscador("institucion", "Institución"),
      productoTiene(),
      ...DESPUES_CON_SECTORES,
    ],
  },
  {
    clave: "poblacion_mejorada",
    nombre: "Población mejorada de raza pecuaria",
    familia: "tecnica",
    ruta: `${VARIEDAD} › Poblaciones mejoradas de razas pecuarias`,
    titulo: { etiqueta: "Nombre de la raza mejorada" },
    fecha: "fecha",
    campos: [
      CIUDAD_OBLIGATORIA,
      anioMes("fecha", "Año y mes", true),
      {
        clave: "certificadoMinisterio",
        etiqueta: "Número o consecutivo del certificado del Ministerio de Agricultura",
        tipo: "texto",
        max: 100,
        cvlac: "obligatorio",
      },
    ],
    soportes: [
      "Certificación del registro de la raza mejorada emitida por el Ministerio de Agricultura",
      "Catálogo de reproductores con mérito genético superior, o evaluación y estimadores de tendencia genética",
    ],
  },
  {
    clave: "variedad_vegetal",
    nombre: "Variedad vegetal",
    familia: "tecnica",
    ruta: `${VARIEDAD} › Variedades vegetales`,
    titulo: { etiqueta: "Nombre de la variedad" },
    fecha: "fechaSolicitud",
    campos: [
      {
        clave: "tipoCiclo",
        etiqueta: "Tipo de ciclo",
        tipo: "lista",
        opciones: opciones([
          ["largo", "Largo"],
          ["corto", "Corto"],
        ]),
      },
      ...SOLICITUD_Y_OBTENCION,
      CIUDAD,
      buscador("institucion", "Institución"),
      URL,
      productoTiene(),
      ...DESPUES_CON_SECTORES,
    ],
  },
  {
    clave: "registro_cientifico",
    nombre: "Nuevo registro científico",
    familia: "tecnica",
    ruta: `${TECNICA} › Nuevo registro científico`,
    titulo: { etiqueta: "Nombre del producto" },
    fecha: "fechaObtencion",
    campos: [
      anioMes("fechaObtencion", "Fecha de obtención", true),
      CIUDAD,
      { clave: "baseDatos", etiqueta: "Base de datos donde está el registro", tipo: "texto", max: 300, cvlac: "obligatorio" },
      { clave: "baseDatosUrl", etiqueta: "Sitio web de la base de datos", tipo: "url", cvlac: "obligatorio" },
      buscador("institucionEmisora", "Institución que emite el registro", "obligatorio"),
      buscador("institucionCertificadora", "Institución certificadora", "obligatorio"),
      { clave: "publicadoEnArticulo", etiqueta: "El registro se publicó en un artículo científico", tipo: "si_no" },
      {
        clave: "articulo",
        etiqueta: "Artículo de investigación",
        tipo: "texto",
        max: 500,
        ayuda: "CvLAC lo elige de los artículos de tu currículo: regístralo antes allí.",
      },
      { clave: "descripcion", etiqueta: "Descripción del nuevo registro científico", tipo: "texto_largo", max: 4000 },
    ],
    soportes: ["Certificado de nuevo registro científico"],
  },
  {
    clave: "planta_piloto",
    nombre: "Planta piloto",
    familia: "tecnica",
    ruta: `${TECNICA} › Planta piloto`,
    titulo: { etiqueta: "Nombre de la planta piloto" },
    fecha: "fecha",
    campos: [FECHA, CIUDAD_OBLIGATORIA, DISPONIBILIDAD, NOMBRE_COMERCIAL, FINANCIADORA_OBLIGATORIA, productoTiene(), ...DESPUES],
  },
  {
    clave: "producto_nutraceutico",
    nombre: "Producto nutracéutico",
    familia: "tecnica",
    ruta: `${TECNICA} › Producto nutracéutico`,
    titulo: { etiqueta: "Nombre del producto" },
    fecha: "fechaInvima",
    campos: [
      { clave: "fechaInvima", etiqueta: "Fecha de obtención del registro del INVIMA", tipo: "fecha", cvlac: "obligatorio" },
      { clave: "paisObtencion", etiqueta: "País de obtención", tipo: "lista_abierta", cvlac: "obligatorio", sugerencias: ["Colombia"] },
      { clave: "titular", etiqueta: "Titular del registro", tipo: "texto", max: 300, cvlac: "obligatorio" },
      { clave: "numeroRegistro", etiqueta: "Número de registro", tipo: "texto", max: 100, cvlac: "obligatorio" },
      PROYECTO_OBLIGATORIO,
    ],
    soportes: ["Soporte de certificación del INVIMA", "Soporte con especificación del proceso científico y tecnológico para obtener el producto"],
  },
  {
    clave: "producto_tecnologico",
    nombre: "Otro producto tecnológico",
    familia: "tecnica",
    ruta: `${TECNICA} › Producto tecnológico`,
    titulo: { etiqueta: "Nombre del producto" },
    fecha: "fecha",
    campos: [
      clase("Tipo de producto tecnológico", [
        ["gen_clonado", "Gen clonado"],
        ["base_datos_referencia", "Base de datos de referencia para investigación"],
        ["coleccion_biologica", "Colección biológica de referencia con información sistematizada"],
        ["otro", "Otro"],
      ]),
      FECHA,
      CIUDAD,
      DISPONIBILIDAD,
      NOMBRE_COMERCIAL,
      FINANCIADORA,
      productoTiene(),
      ...DESPUES,
    ],
  },
  {
    clave: "prototipo",
    nombre: "Prototipo",
    familia: "tecnica",
    ruta: `${TECNICA} › Prototipo`,
    titulo: { etiqueta: "Nombre del prototipo" },
    fecha: "fecha",
    campos: [
      clase(
        "Tipo de prototipo",
        [
          ["industrial", "Industrial"],
          ["servicios", "Servicios"],
        ],
        "obligatorio",
      ),
      FECHA,
      CIUDAD_OBLIGATORIA,
      DISPONIBILIDAD,
      FINANCIADORA_OBLIGATORIA,
      productoTiene(),
      ...DESPUES_CON_SECTORES,
    ],
    nota: "Las capturas de este formulario de CvLAC saltan un tramo entre «Disponibilidad» y «Institución financiadora»: puede pedir algún dato más.",
  },
  {
    clave: "norma_regulacion",
    nombre: "Norma, regulación o legislación",
    familia: "tecnica",
    ruta: `${REGULACION} › Norma, regulación y legislación`,
    titulo: { etiqueta: "Nombre de la norma o regulación" },
    fecha: "fecha",
    campos: [
      clase(
        "Norma, regulación o legislación",
        [
          ["acto_legislativo", "Acto legislativo"],
          ["ambiental_salud", "Ambiental o de salud"],
          ["educativa", "Educativa"],
          ["guia_clinico_forense", "Guía de manejo clínico forense"],
          ["guia_practica_clinica", "Guía de práctica clínica"],
          ["atencion_victimas", "Manuales y modelos de atención a víctimas"],
          ["protocolo_pacientes", "Protocolo de atención a pacientes"],
          ["proyecto_ley", "Proyecto de ley"],
          ["social", "Social"],
          ["tecnica", "Técnica"],
        ],
        "obligatorio",
      ),
      FECHA,
      CIUDAD,
      AMBITO,
      buscador("entidad", "Entidad que la emitió", "obligatorio"),
      { clave: "objeto", etiqueta: "Objeto", tipo: "texto_largo", max: 4000 },
      ...DESPUES,
    ],
  },
  {
    clave: "protocolo_vigilancia",
    nombre: "Protocolo de vigilancia epidemiológica",
    familia: "tecnica",
    ruta: `${REGULACION} › Protocolo de vigilancia epidemiológica`,
    titulo: { etiqueta: "Título del protocolo" },
    fecha: "fecha",
    campos: [
      anioMes("fecha", "Año y mes", true),
      CIUDAD_OBLIGATORIA,
      buscador("institucionEmisora", "Institución emisora del protocolo", "obligatorio"),
      ...DESPUES_CON_SECTORES,
    ],
    soportes: ["Soporte con el protocolo y la certificación del ente emisor"],
  },
  {
    clave: "reglamento_tecnico",
    nombre: "Reglamento técnico",
    familia: "tecnica",
    ruta: `${REGULACION} › Reglamento técnico`,
    titulo: { etiqueta: "Nombre del reglamento técnico" },
    fecha: "fecha",
    campos: [FECHA, CIUDAD, AMBITO, URL, DISPONIBILIDAD, buscador("entidad", "Entidad o institución que lo emitió"), productoTiene(), ...DESPUES],
    nota: "En CvLAC aquí van los estándares mínimos de calidad en la práctica forense, nacional e internacional, asociados a violaciones de derechos humanos y del derecho internacional humanitario.",
  },
  {
    clave: "signo_distintivo",
    nombre: "Signo distintivo",
    familia: "tecnica",
    ruta: `${TECNICA} › Signos distintivos`,
    titulo: { etiqueta: "Título del registro (denominación)" },
    fecha: "fecha",
    campos: [
      { clave: "numeroRegistro", etiqueta: "Número del registro del signo distintivo", tipo: "texto", max: 100, cvlac: "obligatorio" },
      { clave: "titular", etiqueta: "Nombre del titular", tipo: "texto", max: 300, cvlac: "obligatorio" },
      anioMes("fecha", "Año y mes de obtención"),
      { clave: "pais", etiqueta: "País", tipo: "lista_abierta", sugerencias: ["Colombia"] },
      { clave: "clase", etiqueta: "Tipo de signo distintivo", tipo: "lista_abierta", sugerencias: ["Marcas"] },
      { clave: "condicionesUso", etiqueta: "Descripción de las condiciones de uso", tipo: "texto_largo", max: 4000, cvlac: "obligatorio" },
    ],
  },
  {
    clave: "software",
    nombre: "Software",
    familia: "tecnica",
    ruta: `${TECNICA} › Software`,
    titulo: { etiqueta: "Nombre del software" },
    fecha: "fecha",
    campos: [
      clase("Tipo de software", [
        ["computacional", "Computacional"],
        ["multimedia", "Multimedia"],
        ["otra", "Otra"],
      ]),
      FECHA,
      CIUDAD,
      DISPONIBILIDAD,
      URL,
      NOMBRE_COMERCIAL,
      productoTiene(true),
      ...REGISTRO,
      proyecto(),
      { clave: "numeroContrato", etiqueta: "Código o número de contrato", tipo: "texto", max: 100 },
      { clave: "radicadoInforme", etiqueta: "Número del radicado del informe técnico", tipo: "texto", max: 100 },
      FINANCIADORA,
      { clave: "analisis", etiqueta: "Análisis", tipo: "texto_largo", max: 4000, cvlac: "obligatorio" },
      { clave: "diseno", etiqueta: "Diseño", tipo: "texto_largo", max: 4000, cvlac: "obligatorio" },
      { clave: "implementacion", etiqueta: "Implementación", tipo: "texto_largo", max: 4000, cvlac: "obligatorio" },
      { clave: "validacion", etiqueta: "Validación", tipo: "texto_largo", max: 4000, cvlac: "obligatorio" },
      { clave: "plataforma", etiqueta: "Plataforma", tipo: "texto_largo", max: 4000 },
      { clave: "ambiente", etiqueta: "Ambiente", tipo: "texto_largo", max: 4000 },
      ...DESPUES_CON_SECTORES,
    ],
  },
  {
    clave: "demas_trabajos",
    nombre: "Demás trabajos",
    familia: "tecnica",
    ruta: `${TECNICA} › Demás trabajos`,
    titulo: { etiqueta: "Nombre del producto" },
    fecha: "fecha",
    campos: [
      FECHA,
      IDIOMA,
      { clave: "medioDivulgacion", etiqueta: "Medio de divulgación", tipo: "lista_abierta", sugerencias: ["Papel"] },
      buscador("lugar", "Lugar"),
      { clave: "finalidad", etiqueta: "Finalidad", tipo: "texto", max: 300 },
      PALABRAS,
      COAUTORES,
      AREAS,
      SECTORES,
      RECONOCIMIENTOS,
    ],
  },
];

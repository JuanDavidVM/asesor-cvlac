/**
 * El paquete que Trayecta entrega a la extensión de Chrome y al asistente de
 * Python, y el resultado que devuelven. Módulo puro.
 *
 * Lleva datos, no instrucciones: cómo se llena cada formulario de CvLAC lo sabe
 * cada asistente. Lo que falta no se inventa, se avisa.
 */
import { CAMPO_PADRE, camposVigentes, enLista, legible, tipoPorClave } from "@/features/registros/catalogo";

export const FORMATO_PAQUETE = "trayecta-cvlac";
export const FORMATO_RESULTADO = "trayecta-cvlac-resultado";
export const VERSION_PAQUETE = 2;
/** Tope de CvLAC para cada PDF. */
export const MAXIMO_PDF_CVLAC = 2 * 1024 * 1024;

/** Formularios que el asistente sabe llenar. Con `guiado`, la persona inserta cada dato. */
export type ClaseCarga = "evento" | "web" | "articulo" | "guiado";

export interface SoporteCarga {
  nombre: string;
  tipoMime: string;
  tamano: number;
  /** Solo viaja del navegador a la extensión; el archivo descargable no lo lleva. */
  base64?: string;
}

export interface ElementoCarga {
  id: string;
  tipo: string;
  clase: ClaseCarga;
  titulo: string;
  /** Con qué nombre aparece en el listado de CvLAC. */
  enLista: string;
  ruta: string;
  valores: Record<string, string>;
  campos: { clave: string; etiqueta: string; valor: string }[];
  avisos: string[];
  soportes: SoporteCarga[];
  /** Las demás personas del evento, como «Apellidos, Nombres». Se agregan después de guardarlo. */
  integrantes?: string[];
}

export interface Paquete {
  formato: typeof FORMATO_PAQUETE;
  version: typeof VERSION_PAQUETE;
  creadoEn: string;
  elementos: ElementoCarga[];
}

export interface RegistroParaCarga {
  id: string;
  tipo: string;
  titulo: string;
  campos: Record<string, string>;
}

/**
 * CvLAC guarda en Latin-1: una raya larga termina convertida en «¿». Cambia
 * rayas, comillas y puntos suspensivos; `null` si queda algo que no cabe.
 */
export function paraCvlac(texto: string): string | null {
  const limpio = texto
    .replace(/[\u2010-\u2015\u2212]/g, "-")
    .replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"')
    .replace(/[\u2018\u2019\u201a]/g, "'")
    .replace(/\u2026/g, "...")
    .replace(/[\u2002-\u200b\u202f\u00a0]/g, " ")
    .normalize("NFC");
  return [...limpio].every((c) => c.codePointAt(0)! <= 0xff) ? limpio : null;
}

/**
 * Qué dato de Trayecta va en cada casilla que el asistente sabe llenar. El
 * asistente vive fuera de la app y se actualiza aparte, así que sus nombres no
 * dependen de los de la base.
 */
const TEXTOS_WEB = {
  publico: "descripcionPublico",
  formato: "conceptualizacionFormato",
  genero: "descripcionGenero",
  integracion: "integracionUsuario",
  wireframe: "wireframe",
  lineamientos: "lineamientos",
  referentes: "referentes",
  caracteristicas: "caracteristicasTecnicas",
  estructura: "estructuraNarrativa",
};
const DEL_EVENTO = { claseEvento: "tipoEvento", ambito: "ambito", inicio: "fechaInicio", fin: "fechaFin", lugar: "lugar", ciudad: "ciudad", participacion: "roles", institucion: "institucion", rolInstitucion: "tipoParticipacionInstitucion" };
const CASILLAS: Record<Exclude<ClaseCarga, "guiado">, Record<string, string>> = {
  evento: { titulo: "titulo", claseProducto: "subtipo", idioma: "idioma", presentacion: "fechaPresentacion" },
  web: { titulo: "titulo", fecha: "fecha", url: "medioVerificacion", proyecto: "proyecto", ciudad: "ciudad", generoLista: "generoLiterario", presentacion: "clase", componente: "componenteDigital", circulacion: "rutaCirculacion", ...TEXTOS_WEB },
  articulo: { titulo: "titulo", fecha: "fecha", clase: "tipoArticulo", volumen: "volumen", fasciculo: "fasciculo", paginaInicial: "paginaInicial", paginaFinal: "paginaFinal", idioma: "idioma", medio: "medioDivulgacion", url: "url", doi: "doi", issn: "issn", ciudad: "ciudad" },
};

const EN_EVENTO = new Set(["evento_presentacion", "evento_poster"]);

export function claseDeCarga(tipo: string): ClaseCarga {
  if (tipo === "articulo") return "articulo";
  if (tipo === "evento_cientifico" || EN_EVENTO.has(tipo)) return "evento";
  if (tipo === "desarrollo_web") return "web";
  return "guiado";
}

/**
 * Un registro listo para el asistente. Una ponencia o un póster se cargan junto
 * con su evento, que llega en `padre`.
 */
export function elementoDeCarga(r: RegistroParaCarga, soportes: SoporteCarga[] = [], padre: RegistroParaCarga | null = null): ElementoCarga | null {
  const tipo = tipoPorClave(r.tipo);
  if (!tipo) return null;
  const clase = claseDeCarga(r.tipo);
  const avisos: string[] = [];
  const campos: ElementoCarga["campos"] = [];
  const limpio = (etiqueta: string, crudo: string) => {
    const v = paraCvlac(crudo);
    if (v === null) avisos.push(`«${etiqueta}» tiene símbolos que CvLAC no guarda.`);
    return v ?? crudo;
  };
  const leer = (de: RegistroParaCarga, vacios: boolean) => {
    const salida: Record<string, string> = {};
    const t = tipoPorClave(de.tipo)!;
    for (const c of camposVigentes(t, de.campos)) {
      const crudo = legible(c, de.campos[c.clave] ?? "").trim();
      if (crudo) {
        salida[c.clave] = limpio(c.etiqueta, crudo);
        campos.push({ clave: `${de === r ? "" : "evento-"}${c.clave}`, etiqueta: c.etiqueta, valor: salida[c.clave]! });
      } else if (vacios && c.requerido) avisos.push(`CvLAC pide «${c.etiqueta}» y está vacío.`);
    }
    return salida;
  };
  const propios = leer(r, clase !== "guiado");
  const casillas = (mapa: Record<string, string>, de: Record<string, string>) => Object.fromEntries(Object.entries(mapa).flatMap(([a, b]) => (de[b] ? [[a, de[b]!]] : [])));

  let valores: Record<string, string> = propios;
  let nombreEnLista = paraCvlac(r.titulo) ?? r.titulo;
  // El asistente distingue el evento solo del evento con una presentación.
  let paraAsistente = r.tipo;
  let integrantes: string[] = [];
  if (clase === "evento") {
    const evento = EN_EVENTO.has(r.tipo) ? (padre ? leer(padre, true) : {}) : propios;
    integrantes = enLista((EN_EVENTO.has(r.tipo) ? padre : r)?.campos.integrantes ?? "").map((p) => paraCvlac(p) ?? p);
    const nombre = evento.titulo ?? limpio("Evento", r.campos[CAMPO_PADRE] ?? "");
    valores = casillas(DEL_EVENTO, evento);
    const papel = /gestionadora|patrocinadora/i.exec(valores.rolInstitucion ?? "")?.[0];
    if (papel) valores.rolInstitucion = papel.charAt(0).toUpperCase() + papel.slice(1);
    if (EN_EVENTO.has(r.tipo)) {
      paraAsistente = "pon";
      valores = { ...valores, evento: nombre, ...casillas(CASILLAS.evento, propios), ...(r.tipo === "evento_poster" ? { claseProducto: "Póster" } : {}) };
    } else {
      paraAsistente = "taller";
      valores = { ...valores, nombre, tipo: evento.tipoEvento ?? "" };
    }
    nombreEnLista = nombre || nombreEnLista;
  } else if (clase !== "guiado") valores = casillas(CASILLAS[clase], propios);

  if (clase === "web") {
    const pdf = soportes.filter((s) => s.tipoMime === "application/pdf");
    if (pdf.length < 2) avisos.push("CvLAC pide dos PDF: la certificación y el wireframe.");
    for (const s of pdf) if (s.tamano > MAXIMO_PDF_CVLAC) avisos.push(`«${s.nombre}» pesa más de 2 MB, el máximo de CvLAC.`);
  }
  return { id: r.id, tipo: clase === "evento" ? paraAsistente : r.tipo, clase, titulo: paraCvlac(r.titulo) ?? r.titulo, enLista: nombreEnLista, ruta: tipo.rutaCvlac, valores, campos, avisos: [...new Set(avisos)], soportes, ...(integrantes.length ? { integrantes } : {}) };
}

/** Los que se cargan por separado: un evento va con su ponencia si esa también va. */
export function porCargar<T extends { id: string; padreId: string | null }>(registros: readonly T[]): T[] {
  const incluidos = new Set(registros.flatMap((r) => r.padreId ?? []));
  return registros.filter((r) => !incluidos.has(r.id));
}

export function armarPaquete(elementos: ElementoCarga[], creadoEn: string): Paquete {
  return { formato: FORMATO_PAQUETE, version: VERSION_PAQUETE, creadoEn, elementos };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ids que el asistente vio guardados en CvLAC. El resultado lo pudo cambiar
 * cualquiera, así que solo propone: la persona confirma y el servidor comprueba
 * que cada registro sea suyo.
 */
export function leerResultado(entrada: unknown): string[] | null {
  const raiz = entrada as { formato?: unknown; elementos?: unknown } | null;
  if (raiz?.formato !== FORMATO_RESULTADO || !Array.isArray(raiz.elementos)) return null;
  const ids = new Set<string>();
  for (const e of raiz.elementos as Record<string, unknown>[]) {
    if (typeof e?.id === "string" && UUID.test(e.id) && (e.estado === "guardado" || e.estado === "ya_estaba")) ids.add(e.id);
  }
  return [...ids];
}

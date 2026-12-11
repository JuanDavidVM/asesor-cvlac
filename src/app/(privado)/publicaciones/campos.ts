import type { CampoChecklist } from "@/features/publicaciones/checklist";
import {
  MAXIMOS,
  type TipoPublicacion,
} from "@/features/publicaciones/tipos";

/**
 * Campos del formulario de publicaciones, en el orden de los formularios de
 * CvLAC (docs/referencia-cvlac.md). Módulo puro: el formulario y su checklist en
 * vivo salen de aquí, y las reglas de servidor siguen en `features/publicaciones`.
 */

export type ClaseCampo = "texto" | "largo" | "numero" | "mes" | "fecha" | "opcion" | "lista" | "roles";

export interface CampoFormulario {
  clave: string;
  etiqueta: string;
  clase: ClaseCampo;
  maximo?: number;
  ayuda?: string;
  opciones?: readonly { valor: string; texto: string }[];
}

const opciones = (pares: Record<string, string>) =>
  Object.entries(pares).map(([valor, texto]) => ({ valor, texto }));

const texto = (clave: string, etiqueta: string, maximo: number, ayuda?: string): CampoFormulario => ({
  clave,
  etiqueta,
  clase: "texto",
  maximo,
  ...(ayuda ? { ayuda } : {}),
});

const lista = (clave: string, etiqueta: string, ayuda: string): CampoFormulario => ({
  clave,
  etiqueta,
  clase: "lista",
  ayuda,
});

export const ROLES = opciones({
  organizador: "Organizador",
  ponente_magistral: "Ponente magistral",
  ponente: "Ponente",
  asistente: "Asistente",
  compilador_memorias: "Compilador de memorias",
  traductor_simultaneo: "Traductor simultáneo",
});

const MESES = opciones(
  Object.fromEntries(
    ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"].map(
      (nombre, i) => [String(i + 1), nombre],
    ),
  ),
);

const paginas = [
  texto("paginaInicial", "Página inicial", MAXIMOS.pagina),
  texto("paginaFinal", "Página final", MAXIMOS.pagina),
];

const disciplinas = lista("disciplinas", "Disciplinas", "Una por línea.");
const medioDivulgacion = texto("medioDivulgacion", "Medio de divulgación", MAXIMOS.medioDivulgacion, "Papel, electrónico…");

const POR_TIPO: Record<TipoPublicacion, CampoFormulario[]> = {
  articulo: [
    {
      clave: "tipoArticulo",
      etiqueta: "Tipo de artículo",
      clase: "opcion",
      opciones: opciones({ completo: "Completo", corto: "Corto", revision: "Revisión", caso_clinico: "Caso clínico" }),
    },
    texto("revista", "Revista", MAXIMOS.revista),
    texto("issn", "ISSN", MAXIMOS.issn, "Formato 1234-567X. CvLAC identifica la revista por él."),
    texto("volumen", "Volumen", MAXIMOS.volumen),
    texto("fasciculo", "Fascículo", MAXIMOS.fasciculo, "Si la revista no tiene, CvLAC pide «N/A»."),
    texto("serie", "Serie", MAXIMOS.serie),
    ...paginas,
    texto("idioma", "Idioma", MAXIMOS.idioma),
    texto("ciudad", "Ciudad", MAXIMOS.ciudad),
    medioDivulgacion,
  ],
  libro: [
    texto("editorial", "Editorial", MAXIMOS.editorial),
    texto("isbn", "ISBN", MAXIMOS.isbn, "Como 978-958-15481-8-8."),
    {
      clave: "medioPublicacion",
      etiqueta: "Medio de publicación",
      clase: "opcion",
      opciones: opciones({
        editorial_nacional: "Editorial nacional",
        indexado_bci_scopus: "Libro indexado en BCI o Scopus",
        editorial_internacional: "Editorial internacional",
      }),
    },
    disciplinas,
    texto("ciudad", "Lugar de publicación", MAXIMOS.ciudad),
    medioDivulgacion,
  ],
  capitulo_libro: [
    texto("libro", "Título del libro", MAXIMOS.libro),
    texto("editorial", "Editorial", MAXIMOS.editorial),
    texto("isbn", "ISBN", MAXIMOS.isbn),
    ...paginas,
    { clave: "numeroPaginas", etiqueta: "Número de páginas", clase: "numero" },
    texto("serie", "Serie", MAXIMOS.serie),
    texto("edicion", "Edición", MAXIMOS.edicion),
    disciplinas,
    texto("ciudad", "Lugar de publicación", MAXIMOS.ciudad),
    medioDivulgacion,
  ],
  ponencia: [
    texto("evento", "Nombre del evento", MAXIMOS.evento),
    {
      clave: "modalidad",
      etiqueta: "Producto del evento",
      clase: "opcion",
      opciones: opciones({ presentacion: "Presentación de trabajo", poster: "Póster", capitulo_memoria: "Capítulo de memoria" }),
    },
    texto("tipoEvento", "Tipo de evento", MAXIMOS.tipoEvento),
    { clave: "ambito", etiqueta: "Ámbito", clase: "opcion", opciones: opciones({ nacional: "Nacional", internacional: "Internacional" }) },
    texto("ciudad", "Ciudad o municipio", MAXIMOS.ciudad),
    { clave: "fechaInicio", etiqueta: "Fecha de inicio", clase: "fecha", ayuda: "Debe caer en el año y el mes de arriba." },
    { clave: "fechaFin", etiqueta: "Fecha de fin", clase: "fecha" },
    { clave: "roles", etiqueta: "Tu rol en el evento", clase: "roles", opciones: ROLES },
    texto("institucion", "Institución", MAXIMOS.institucion),
  ],
  investigacion: [texto("proyecto", "Proyecto de investigación", MAXIMOS.proyecto)],
};

/** Título, año y mes van primero en todos los tipos, como en CvLAC. */
const INICIO: CampoFormulario[] = [
  { clave: "titulo", etiqueta: "Título", clase: "texto", maximo: MAXIMOS.titulo },
  { clave: "anio", etiqueta: "Año", clase: "numero" },
  { clave: "mes", etiqueta: "Mes", clase: "mes", opciones: MESES },
];

/** Lo que CvLAC pide después de guardar, y los enlaces. */
function final(tipo: TipoPublicacion): CampoFormulario[] {
  const campos = [lista("coautores", "Coautores", "Uno por línea, como «Apellidos, Nombres». Inclúyete en tu posición.")];
  if (tipo !== "investigacion") {
    campos.push(
      lista("palabrasClave", "Palabras clave", "Una por línea, de la más a la menos importante."),
      lista("areasConocimiento", "Áreas de conocimiento", "Una por línea, en orden de relevancia."),
    );
  }
  if (tipo === "articulo" || tipo === "libro" || tipo === "ponencia") {
    campos.push(lista("reconocimientos", "Reconocimientos", "Premios o menciones, uno por línea."));
  }
  campos.push(
    texto("doi", "DOI", MAXIMOS.doi, "Como 10.1145/1067268."),
    texto("url", "Sitio web (URL)", MAXIMOS.url),
    { clave: "descripcion", etiqueta: "Descripción", clase: "largo", maximo: MAXIMOS.descripcion },
  );
  return campos;
}

export function camposDe(tipo: TipoPublicacion): CampoFormulario[] {
  return [...INICIO, ...POR_TIPO[tipo], ...final(tipo)];
}

/** Lo que Trayecta exige para guardar, además de título y año. */
export const EXIGIDO_AL_GUARDAR: Record<TipoPublicacion, string | null> = {
  articulo: "revista",
  libro: "editorial",
  capitulo_libro: "libro",
  ponencia: "evento",
  investigacion: null,
};

/** Valores del formulario: texto, o lista de valores marcados (roles). */
export type Valores = Record<string, string | string[]>;

/** Convierte lo escrito en lo que espera el servidor: listas por línea. */
export function aEntrada(tipo: TipoPublicacion, valores: Valores): Record<string, unknown> {
  const entrada: Record<string, unknown> = { tipo };
  for (const campo of camposDe(tipo)) {
    const valor = valores[campo.clave] ?? "";
    entrada[campo.clave] =
      campo.clase === "lista" && typeof valor === "string"
        ? valor.split("\n").map((linea) => linea.trim()).filter(Boolean)
        : valor;
  }
  return entrada;
}

/** Valores del formulario a partir de una publicación guardada. */
export function desdePublicacion(publicacion: Record<string, unknown>): Valores {
  const valores: Valores = {};
  for (const [clave, valor] of Object.entries(publicacion)) {
    if (valor === null || valor === undefined) continue;
    if (clave === "roles" && Array.isArray(valor)) valores[clave] = valor.map(String);
    else if (Array.isArray(valor)) valores[clave] = valor.join("\n");
    else if (typeof valor === "string" || typeof valor === "number") valores[clave] = String(valor);
  }
  return valores;
}

/** Lo que el checklist necesita para evaluarse en vivo, sin ir al servidor. */
export function aEvaluable(tipo: TipoPublicacion, valores: Valores) {
  const entrada = aEntrada(tipo, valores);
  const evaluable: Record<string, unknown> = { tipo, reportadoEn: null };
  for (const [clave, valor] of Object.entries(entrada)) {
    evaluable[clave] = valor === "" || (Array.isArray(valor) && valor.length === 0) ? null : valor;
  }
  return evaluable as { tipo: TipoPublicacion; reportadoEn: null } & Partial<Record<CampoChecklist, string | string[] | null>>;
}

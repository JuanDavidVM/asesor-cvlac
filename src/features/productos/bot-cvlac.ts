/**
 * Traduce productos de Trayecta al JSON que lee el bot de carga: el evento
 * científico (`cvlac_bot/eventos/crear_evento.py`) y el desarrollo web
 * (`cvlac_bot/desarrollos_web/bot.py`). Módulo puro.
 *
 * Trayecta no entra a CvLAC ni conoce contraseñas: la persona descarga este
 * archivo y corre el bot en su equipo, donde inicia sesión ella misma
 * (docs/bot-cvlac.md). Lo que Trayecta no sabe traducir a un código de CvLAC
 * no se inventa: queda en `_trayecta.pendientes` y el JSON lo omite.
 */
export const VERSION_EXPORTACION_BOT = 1;

export interface ProductoParaBot {
  tipo: string;
  titulo: string;
  campos: Record<string, unknown>;
}

export interface Pendiente {
  campo: string;
  mensaje: string;
}

export interface ExportacionBot {
  archivo: string;
  /** El evento es un objeto; los desarrollos web van en una lista, como `datos.json`. */
  datos: Record<string, unknown> | Record<string, unknown>[];
  /** Sin resolverlos, el bot no puede guardar el producto. */
  pendientes: Pendiente[];
  /** Lo que conviene saber: lo que el bot no carga o lo que pondrá por defecto. */
  avisos: string[];
}

const TIPO: Record<string, string> = { congreso: "CG", seminario: "SE", simposio: "SI", encuentro: "EN", taller: "TA", otro: "OT" };
const AMBITO: Record<string, string> = { nacional: "N", internacional: "I" };
const ROL: Record<string, string> = {
  organizador: "OR",
  ponente_magistral: "PM",
  ponente: "PO",
  asistente: "AS",
  compilador_memorias: "CM",
  traductor_simultaneo: "TR",
};
const SUBTIPO: Record<string, string> = { ponencia: "2J6", conferencia: "2J2", comunicacion: "2J1", otro: "2J9" };
const PARTICIPACION: Record<string, string> = { gestionadora: "GS", patrocinadora: "PT" };

/** Códigos de ciudad que el bot documenta; las demás se eligen en CvLAC. */
const BOGOTA = { pais: "COL", depto: "DC", municipio: "0000000000;397" };
const CALI = { pais: "COL", depto: "VL", municipio: "0000000000;1216" };
const CIUDADES: Record<string, { pais: string; depto: string; municipio: string }> = {
  bogota: BOGOTA,
  "bogota d c": BOGOTA,
  cali: CALI,
  "santiago de cali": CALI,
};
/** Lo que el bot de desarrollos web comprueba en la ciudad elegida. */
const CONTIENE: Record<string, string> = { DC: "BOGOT", VL: "CALI" };
const IDIOMAS: Record<string, string> = { espanol: "ES" };
const PAISES: Record<string, string> = { colombia: "COL" };

/** Minúsculas, sin tildes ni signos: para comparar nombres escritos a mano. */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * CvLAC guarda en Latin-1: cambia rayas y comillas tipográficas como el bot.
 * Devuelve `null` si queda algún carácter que CvLAC no admite.
 */
export function paraLatin1(texto: string): string | null {
  const limpio = texto
    .replace(/[—–]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, "...");
  return [...limpio].every((c) => c.codePointAt(0)! <= 0xff) ? limpio : null;
}

const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const lista = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

function nombreArchivo(titulo: string): string {
  const base = normalizar(titulo).split(" ").slice(0, 8).join("-");
  return `evento-${base || "sin-nombre"}.json`;
}

/** El evento y sus productos, como los espera el bot. `hijos` en el orden en que se crearon. */
export function eventoParaBot(evento: ProductoParaBot, hijos: readonly ProductoParaBot[]): ExportacionBot {
  const c = evento.campos;
  const pendientes: Pendiente[] = [];
  const avisos: string[] = [];
  const datos: Record<string, unknown> = {};

  const latin = (campo: string, etiqueta: string, valor: string | undefined): string | undefined => {
    if (valor === undefined) return undefined;
    const limpio = paraLatin1(valor);
    if (limpio === null) pendientes.push({ campo, mensaje: `${etiqueta} tiene caracteres que CvLAC no guarda (emojis o símbolos): cámbialos.` });
    return limpio ?? undefined;
  };
  const codigo = (campo: string, etiqueta: string, tabla: Record<string, string>, valor: unknown): string | undefined => {
    const v = texto(valor);
    if (!v) {
      pendientes.push({ campo, mensaje: `Falta ${etiqueta.toLowerCase()}.` });
      return undefined;
    }
    if (!tabla[v]) pendientes.push({ campo, mensaje: `${etiqueta} «${v}» no tiene código de CvLAC: elígelo de la lista.` });
    return tabla[v];
  };

  const nombre = latin("titulo", "El nombre del evento", texto(evento.titulo));
  if (nombre) datos.nombre = nombre;
  const tipo = codigo("tipoEvento", "Tipo de evento", TIPO, c.tipoEvento);
  if (tipo) datos.tipo = tipo;
  const ambito = codigo("ambito", "Ámbito", AMBITO, c.ambito);
  if (ambito) datos.ambito = ambito;

  const ciudad = texto(c.ciudad);
  if (!ciudad) pendientes.push({ campo: "ciudad", mensaje: "Falta ciudad o municipio." });
  else if (CIUDADES[normalizar(ciudad)]) datos.ciudad = CIUDADES[normalizar(ciudad)];
  else
    pendientes.push({
      campo: "ciudad",
      mensaje: `No tenemos el código de CvLAC de «${ciudad}». Búscalo con ver.py (selector de ciudad) y escribe "ciudad": {"pais", "depto", "municipio"}.`,
    });

  const inicio = texto(c.fechaInicio);
  if (inicio) datos.inicio = inicio;
  else pendientes.push({ campo: "fechaInicio", mensaje: "Falta la fecha de inicio." });
  const fin = texto(c.fechaFin);
  if (fin) datos.fin = fin;
  else pendientes.push({ campo: "fechaFin", mensaje: "Falta la fecha de fin (si duró un día, es la misma de inicio)." });

  const lugar = latin("lugar", "El lugar", texto(c.lugar));
  if (lugar) datos.lugar = lugar;

  const roles = lista(c.roles).map((r) => ROL[r]).filter((r): r is string => Boolean(r));
  if (roles.length) datos.roles = roles;
  else pendientes.push({ campo: "roles", mensaje: "Falta tu rol en el evento." });

  const institucion = latin("institucion", "La institución", texto(c.institucion));
  if (!institucion) pendientes.push({ campo: "institucion", mensaje: "Falta la institución." });
  else {
    // CvLAC elige la institución por sus códigos (macro y sede), que Trayecta no conoce. Sin tipo de
    // participación se usa el que CvLAC trae marcado: patrocinadora.
    datos.institucion_por_resolver = { rol: PARTICIPACION[texto(c.tipoParticipacionInstitucion) ?? ""] ?? "PT", buscar: institucion };
    pendientes.push({
      campo: "institucion",
      mensaje: `Busca «${institucion}» con eventos/buscar_institucion.py y completa "institucion": {"rol", "buscar", "macro", "sede", "nombre"}.`,
    });
  }

  const resumen = latin("resumen", "El resumen", texto(c.resumen));
  if (resumen) datos.resumen = resumen;

  // El bot registra un solo producto al crear el evento: el primero que haya.
  const [primero, ...demas] = hijos.filter((h) => h.tipo === "evento_presentacion" || h.tipo === "evento_poster");
  if (primero) datos.producto = productoParaBot(primero, pendientes, avisos);
  for (const h of [...demas, ...hijos.filter((h) => h.tipo === "evento_capitulo_memoria")]) {
    avisos.push(`El bot no carga «${h.titulo}»: regístralo a mano dentro del evento en CvLAC.`);
  }

  const integrantes = lista(c.integrantes);
  if (integrantes.length) {
    datos.integrantes_por_resolver = integrantes.map((n) => ({ nombre: n, cvlac: null, rol: "PO" }));
    avisos.push("Después de guardar, agrega a cada integrante con eventos/integrante.py; su código de CvLAC sale de eventos/buscar_persona.py.");
  }
  if (lista(c.palabrasClave).length || lista(c.areasConocimiento).length || lista(c.reconocimientos).length) {
    avisos.push("El bot no carga palabras clave, áreas ni reconocimientos: complétalos a mano en el detalle del evento.");
  }

  datos._trayecta = {
    version: VERSION_EXPORTACION_BOT,
    instrucciones: "Resuelve los pendientes, quita este bloque si quieres y prueba sin guardar: python3 eventos/crear_evento.py ARCHIVO",
    pendientes: pendientes.map((p) => p.mensaje),
    avisos,
  };
  return { archivo: nombreArchivo(evento.titulo), datos, pendientes, avisos };
}

function productoParaBot(h: ProductoParaBot, pendientes: Pendiente[], avisos: string[]): Record<string, unknown> {
  const c = h.campos;
  const p: Record<string, unknown> = { clase: h.tipo === "evento_poster" ? "poster" : "presentacion" };
  const nombre = paraLatin1(h.titulo);
  if (nombre === null) pendientes.push({ campo: "producto", mensaje: `El título «${h.titulo}» tiene caracteres que CvLAC no guarda.` });
  else p.nombre = nombre;

  if (p.clase === "presentacion") {
    const subtipo = SUBTIPO[texto(c.subtipo) ?? ""];
    if (subtipo) p.subtipo = subtipo;
    else pendientes.push({ campo: "producto", mensaje: `Falta el tipo de presentación de «${h.titulo}» (ponencia, conferencia…).` });
  } else if (texto(c.lugar)) {
    p.lugar = paraLatin1(texto(c.lugar)!) ?? undefined;
  }

  const fecha = texto(c.fechaPresentacion);
  if (fecha) p.fecha = fecha;
  else pendientes.push({ campo: "producto", mensaje: `Falta la fecha de presentación de «${h.titulo}».` });

  const idioma = texto(c.idioma);
  if (idioma && IDIOMAS[normalizar(idioma)]) p.idioma = IDIOMAS[normalizar(idioma)];
  else if (idioma) pendientes.push({ campo: "producto", mensaje: `Escribe el código de CvLAC del idioma «${idioma}» en "idioma" (español es ES).` });
  else avisos.push(`«${h.titulo}» no tiene idioma: el bot pondrá español.`);

  const pais = texto(c.pais);
  if (pais && PAISES[normalizar(pais)]) p.pais = PAISES[normalizar(pais)];
  else if (pais) pendientes.push({ campo: "producto", mensaje: `Escribe el código de CvLAC del país «${pais}» en "pais" (Colombia es COL).` });
  else avisos.push(`«${h.titulo}» no tiene país: el bot pondrá Colombia.`);
  return p;
}

/** Los productos que el bot sabe cargar. */
export const TIPOS_CON_BOT = ["evento_cientifico", "desarrollo_web"] as const;

/**
 * Códigos del formulario de desarrollos web que el bot documenta. Lo que no
 * está aquí se busca en CvLAC: no se inventa.
 */
const PUBLICO: Record<string, string> = { juvenil: "JV", jovenes: "JV", adulto: "AD", adultos: "AD" };
/** Selector de CvLAC, campo de Trayecta, etiqueta, códigos conocidos y lo que pone el bot si no se dice. */
const FIJOS: readonly { selector: string; campo: string; etiqueta: string; codigos: Record<string, string>; defecto: string }[] = [
  { selector: "#tpo_genero", campo: "generoLiterario", etiqueta: "Género literario", codigos: { argumental: "AR" }, defecto: "Argumental (AR)" },
  {
    selector: "#tpo_presentacion",
    campo: "clase",
    etiqueta: "Tipo",
    codigos: { "pagina web": "PW", "pagina web o blog": "PW" },
    defecto: "Página web (PW)",
  },
  { selector: "#tpo_componente_dig", campo: "componenteDigital", etiqueta: "Componente digital", codigos: { "soporte web": "SW" }, defecto: "Soporte web (SW)" },
  {
    selector: "#tpo_circulacion_prop",
    campo: "rutaCirculacion",
    etiqueta: "Ruta de circulación",
    codigos: { "con cobertura sobre todo el territorio nacional": "CN" },
    defecto: "Con cobertura sobre todo el territorio nacional (CN)",
  },
];
/** Los nueve textos, en el orden de `s` del bot (el mismo del formulario). */
const TEXTOS_WEB: readonly [string, string][] = [
  ["descripcionPublico", "Descripción del público objetivo"],
  ["conceptualizacionFormato", "Conceptualización del formato"],
  ["descripcionGenero", "Descripción del género"],
  ["integracionUsuario", "¿Cómo se integra el usuario…?"],
  ["wireframe", "Wireframe o esquema de página"],
  ["lineamientos", "Lineamientos conceptuales"],
  ["referentes", "Referentes creativos"],
  ["caracteristicasTecnicas", "Características técnicas"],
  ["estructuraNarrativa", "Estructura narrativa"],
];

/** Clave corta del producto en `datos.json`: tres palabras de más de dos letras, en mayúscula. */
export function claveBot(titulo: string): string {
  const base = normalizar(titulo).split(" ").filter((p) => p.length > 2).slice(0, 3).join("_").toUpperCase().slice(0, 30);
  return base || "PRODUCTO";
}

/**
 * Un desarrollo web como entrada de `desarrollos_web/datos.json`. Lo que el bot
 * toma de `config.json` (mes, proyecto, ciudad, público y códigos fijos) vale
 * para toda la cuenta: va en `_trayecta.config` para copiarlo allí.
 */
export function desarrolloWebParaBot(producto: ProductoParaBot): ExportacionBot {
  const c = producto.campos;
  const pendientes: Pendiente[] = [];
  const avisos: string[] = [];
  const latin = (campo: string, etiqueta: string, valor: string | undefined): string | undefined => {
    if (valor === undefined) return undefined;
    const limpio = paraLatin1(valor);
    if (limpio === null) pendientes.push({ campo, mensaje: `${etiqueta} tiene caracteres que CvLAC no guarda (emojis o símbolos): cámbialos.` });
    return limpio ?? undefined;
  };

  const key = claveBot(producto.titulo);
  const entrada: Record<string, unknown> = { key };
  const nombre = latin("titulo", "El nombre", texto(producto.titulo));
  if (nombre) entrada.nombre = nombre;

  const fecha = texto(c.fecha);
  const [anio, mes] = (fecha ?? "").split("-");
  if (anio) entrada.anio = anio;
  else pendientes.push({ campo: "fecha", mensaje: "Falta la fecha de presentación." });

  const url = latin("medioVerificacion", "El medio de verificación", texto(c.medioVerificacion));
  if (url) entrada.url = url;
  else pendientes.push({ campo: "medioVerificacion", mensaje: "Falta el medio de verificación (el enlace del desarrollo)." });

  entrada.autores = "";
  pendientes.push({
    campo: "autores",
    mensaje: `Escribe en "autores" los autores, contigo incluido tal como lo busca "autor" en config.json: el bot solo carga los productos donde figuras.`,
  });

  entrada.s = TEXTOS_WEB.map(([campo, etiqueta]) => {
    const v = latin(campo, `«${etiqueta}»`, texto(c[campo]));
    if (!texto(c[campo])) pendientes.push({ campo, mensaje: `Falta «${etiqueta}»: CvLAC lo pide.` });
    return v ?? "";
  });

  entrada.soporte = "";
  entrada.wireframe = "";
  pendientes.push({
    campo: "soportes",
    mensaje: `Escribe en "soporte" y "wireframe" las rutas de los dos PDF (la certificación de alianza y el wireframe), relativas a la carpeta desarrollos_web.`,
  });

  // Lo que el bot toma de config.json, para toda la cuenta.
  const config: Record<string, unknown> = {};
  const cuenta: Record<string, unknown> = {};
  if (mes) cuenta.mes = String(Number(mes));
  else pendientes.push({ campo: "fecha", mensaje: "Falta el mes de presentación: CvLAC lo pide y el bot lo toma de config.json." });
  const proyecto = latin("proyecto", "El proyecto", texto(c.proyecto));
  if (proyecto) cuenta.proyecto = [proyecto];
  else pendientes.push({ campo: "proyecto", mensaje: "Falta el proyecto de investigación: el bot lo busca en la lista de CvLAC por su nombre." });
  config.cuenta = cuenta;
  avisos.push("El bot usa el mismo mes y proyecto para todos los desarrollos web de la cuenta (config.json): cárgalos por grupos si cambian.");

  const ciudad = texto(c.ciudad);
  const lugar = ciudad ? CIUDADES[normalizar(ciudad)] : undefined;
  if (lugar) config.ciudad = { ...lugar, contiene: CONTIENE[lugar.depto] };
  else
    pendientes.push({
      campo: "ciudad",
      mensaje: ciudad
        ? `No tenemos el código de CvLAC de «${ciudad}». Búscalo con ver.py y escribe "ciudad" en config.json.`
        : "Falta la ciudad: sin ella el bot pone Cali.",
    });

  const publico = lista(c.publicoObjetivo);
  const codigos = publico.map((p) => PUBLICO[normalizar(p)]);
  if (!publico.length) avisos.push("Sin público objetivo, el bot pone Juvenil y Adulto.");
  else if (codigos.every(Boolean)) config.publico = codigos;
  else
    pendientes.push({
      campo: "publicoObjetivo",
      mensaje: `Solo conocemos los códigos de Juvenil (JV) y Adulto (AD): escribe en "publico" de config.json los de ${publico
        .filter((_, i) => !codigos[i])
        .map((p) => `«${p}»`)
        .join(", ")}.`,
    });

  const fijos: Record<string, string> = {};
  for (const f of FIJOS) {
    const v = texto(c[f.campo]);
    const codigo = v ? f.codigos[normalizar(v)] : undefined;
    if (codigo) fijos[f.selector] = codigo;
    else if (v) pendientes.push({ campo: f.campo, mensaje: `${f.etiqueta} «${v}» no tiene código conocido; el bot pondría ${f.defecto}. Escribe su código en "fijos" de config.json.` });
    else avisos.push(`Sin «${f.etiqueta}», el bot pondrá ${f.defecto}.`);
  }
  // `fijos` reemplaza entero el valor del bot: solo se propone si están los cuatro.
  if (Object.keys(fijos).length === FIJOS.length) config.fijos = fijos;

  if (c.enfoqueDiferencial === true) avisos.push("El bot no marca el enfoque diferencial: márcalo a mano antes de guardar.");

  entrada._trayecta = {
    version: VERSION_EXPORTACION_BOT,
    instrucciones: `Añade este producto a desarrollos_web/datos.json (es una lista), copia _trayecta.config en config.json y prueba sin guardar: python3 desarrollos_web/bot.py llenar ${key}`,
    config,
    pendientes: pendientes.map((p) => p.mensaje),
    avisos,
  };
  const base = normalizar(producto.titulo).split(" ").slice(0, 8).join("-") || "sin-nombre";
  return { archivo: `desarrollo-web-${base}.json`, datos: [entrada], pendientes, avisos };
}

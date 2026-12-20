/**
 * Traduce un evento científico de Trayecta al JSON que lee el bot de carga
 * (`cvlac_bot/eventos/crear_evento.py`). Módulo puro.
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
  datos: Record<string, unknown>;
  /** Sin resolverlos, el bot no puede guardar el evento. */
  pendientes: Pendiente[];
  /** Lo que el bot no carga y queda para hacerlo a mano en CvLAC. */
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
const CIUDADES: Record<string, { pais: string; depto: string; municipio: string }> = {
  bogota: { pais: "COL", depto: "DC", municipio: "0000000000;397" },
  "bogota d c": { pais: "COL", depto: "DC", municipio: "0000000000;397" },
  cali: { pais: "COL", depto: "VL", municipio: "0000000000;1216" },
  "santiago de cali": { pais: "COL", depto: "VL", municipio: "0000000000;1216" },
};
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

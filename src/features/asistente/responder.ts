import { cuandoEs, diaLocal } from "@/components/fechas";
import { porCargar } from "@/features/cvlac/paquete";
import { esperaSoporte, FAMILIAS, resumir, TIPOS, tipoPorClave, type Estado, type Faltante } from "@/features/registros/catalogo";
import { tareasPendientes } from "@/features/registros/siguiente";

/**
 * Responde con los datos de la persona, sin salir de Trayecta. Módulo puro:
 * entiende lo que más se pregunta y propone acciones reales. Lo que no
 * entiende devuelve `null`, y ahí puede entrar un modelo de lenguaje.
 */
export interface RegistroDato {
  id: string;
  codigo: string;
  clase: string;
  padreId: string | null;
  tipo: string;
  familia: string;
  titulo: string;
  anio: number | null;
  campos: Record<string, string>;
  estado: Estado;
  faltantes: Faltante[];
  evidencias: number;
  actualizadoEn: string;
}
export interface RecordatorioDato {
  id: string;
  titulo: string;
  fecha: string;
  registroId: string | null;
  completadoEn: string | null;
}
export interface Datos {
  registros: RegistroDato[];
  recordatorios: RecordatorioDato[];
  hoy: string;
}

export interface Punto {
  icono: string;
  titulo: string;
  detalle: string;
  href: string;
  tono?: "falta" | "vencido";
}
export type Accion =
  | { tipo: "ir"; nombre: string; href: string }
  | { tipo: "copiar"; nombre: string; valor: string }
  | { tipo: "recordar"; nombre: string; titulo: string; fecha: string; registro: { id: string; clase: string } | null };
export interface RespuestaAsistente {
  texto: string;
  puntos: Punto[];
  acciones: Accion[];
  /** Registros con los que el bot de CvLAC se abre ahí mismo, en la respuesta. */
  bot?: string[];
}

export const normal = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ/ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const nombreFalta = (f: Faltante) => f.etiqueta;

export function puntoDe(r: RegistroDato): Punto {
  const falta = r.estado === "pendiente" && r.faltantes.length > 0;
  return {
    icono: r.tipo,
    titulo: r.titulo,
    detalle: falta ? `Falta: ${r.faltantes.map(nombreFalta).join(", ")}` : { pendiente: "Por completar", preparado: "Listo para CvLAC", actualizar: "Cambió después de reportarlo", reportado: "En CvLAC" }[r.estado],
    href: falta ? `/registros?abrir=${r.id}&campo=${r.faltantes[0]!.clave}` : `/registros?abrir=${r.id}`,
    ...(falta ? { tono: "falta" as const } : {}),
  };
}

/** Palabras con las que la gente nombra cada tipo. */
const ALIAS: [string, RegExp][] = [
  ["evento_poster", /\bposter(es)?\b/],
  ["articulo", /\b(articulos?|papers?)\b/],
  ["capitulo_libro", /\bcapitulos?\b/],
  ["manual_guia", /\b(cartillas?|manual(es)?|guias? especializadas?)\b/],
  ["libro_formacion", /\blibros? de formacion\b/],
  ["libro_divulgacion", /\blibros? de divulgacion\b/],
  ["libro", /\blibros?\b/],
  ["evento_presentacion", /\b(ponencias?|conferencias?)\b/],
  ["evento_cientifico", /\b(congresos?|eventos?|seminarios?|taller(es)?|foros?|ferias?|simposios?)\b/],
  ["software", /\b(softwares?|aplicacion(es)?|programa de computador)\b/],
  ["prototipo", /\bprototipos?\b/],
  ["trabajo_dirigido", /\b(tesis|trabajos? de grado|dirigid[oa]s?)\b/],
  ["proyecto", /\bproyectos?\b/],
  ["idioma", /\b(idiomas?|ingles|frances|portugues)\b/],
  ["experiencia", /\b(experiencia|cargos?|trabajo actual)\b/],
  ["formacion_academica", /\b(formacion academica|maestrias?|doctorados?|pregrados?|titulos? academicos?)\b/],
  ["formacion_complementaria", /\b(diplomados?|formacion complementaria)\b/],
  ["linea_investigacion", /\blineas? de investigacion\b/],
  ["reconocimiento", /\b(premios?|reconocimientos?|distincion(es)?)\b/],
  ["par_evaluador", /\bpar(es)? evaluador(es)?\b/],
  ["jurado_trabajo_grado", /\bjurados?\b/],
  ["pasc_interes_social", /\b(apropiacion social|semilleros?|comunidad(es)?)\b/],
  ["desarrollo_web", /\b(desarrollos? web|sitios? web|paginas? web)\b/],
  ["contenido_sonoro", /\b(podcasts?|radio)\b/],
  ["contenido_audiovisual", /\b(videos?|documental(es)?)\b/],
  ["curso_corta_duracion", /\bcursos? (dictados?|cortos?|de corta duracion)\b/],
  ["red_conocimiento", /\bred(es)? de conocimiento\b/],
  ["obra_producto", /\bobras?\b/],
  ["consultoria", /\bconsultorias?\b/],
  ["investigacion", /\binformes? de investigacion\b/],
];
const tipoEn = (q: string) => tipoPorClave(ALIAS.find(([, p]) => p.test(q))?.[0] ?? "");
const familiaEn = (q: string) => FAMILIAS.find((f) => q.includes(normal(f.nombre)));

const MUDAS = new Set("que cual como donde cuando para por con sin una uno unos unas los las del mis tus este esta esto hay tengo tiene esta estan falta faltan pide piden dato datos registro registros cvlac trayecta sobre quiero puedo hacer".split(" "));
/** El registro del que habla la pregunta, si se reconoce por su título o código. */
function registroEn(q: string, registros: RegistroDato[]): RegistroDato | null {
  const palabras = q.split(" ").filter((p) => p.length > 3 && !MUDAS.has(p));
  let mejor: { r: RegistroDato; n: number } | null = null;
  for (const r of registros) {
    if (q.includes(normal(r.codigo).replace("-", " "))) return r;
    const titulo = new Set(normal(r.titulo).split(" "));
    const n = palabras.filter((p) => titulo.has(p)).length;
    if (n >= Math.min(2, titulo.size) && n > (mejor?.n ?? 0)) mejor = { r, n };
  }
  return mejor?.r ?? null;
}

const DIAS_SEMANA = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** Encuentra una fecha dicha en palabras. Devuelve también el trozo que la dice, para quitarlo del título. */
export function fechaEn(q: string, hoy: string): { fecha: string; trozo: string } | null {
  const base = new Date(`${hoy}T12:00:00`);
  const en = (dias: number, trozo: string) => ({ fecha: diaLocal(dias, base), trozo });
  let m = /\bpasado manana\b/.exec(q);
  if (m) return en(2, m[0]);
  m = /\bmanana\b/.exec(q);
  if (m) return en(1, m[0]);
  m = /\bhoy\b/.exec(q);
  if (m) return en(0, m[0]);
  m = /\b(?:en|dentro de) (\d{1,3}|un|una|dos|tres|cuatro|cinco|seis) (dias?|semanas?|mes(?:es)?)\b/.exec(q);
  if (m) {
    const n = Number(m[1]) || ({ un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 } as Record<string, number>)[m[1]!]!;
    return en(n * (m[2]!.startsWith("sem") ? 7 : m[2]!.startsWith("mes") ? 30 : 1), m[0]);
  }
  m = new RegExp(`\\b(?:el )?(\\d{1,2}) de (${MESES.join("|")})(?: de (\\d{4}))?\\b`).exec(q);
  if (m) {
    const mes = MESES.indexOf(m[2]!);
    const dia = Number(m[1]);
    const arma = (anio: number) => diaLocal(0, new Date(anio, mes, dia));
    const valida = new Date(2024, mes, dia).getMonth() === mes && dia > 0;
    if (!valida) return null;
    const fecha = m[3] ? arma(Number(m[3])) : arma(base.getFullYear()) < hoy ? arma(base.getFullYear() + 1) : arma(base.getFullYear());
    return { fecha, trozo: m[0] };
  }
  m = new RegExp(`\\b(?:el |este |proximo )*(${DIAS_SEMANA.join("|")})\\b`).exec(q);
  if (m) return en((DIAS_SEMANA.indexOf(m[1]!) - base.getDay() + 7) % 7 || 7, m[0]);
  m = /\b(?:la )?(?:proxima semana|semana que viene)\b/.exec(q);
  return m ? en(7, m[0]) : null;
}

const ir = (nombre: string, href: string): Accion => ({ tipo: "ir", nombre, href });
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function responder(pregunta: string, d: Datos): RespuestaAsistente | null {
  const q = normal(pregunta);
  if (!q) return null;
  const vivos = d.registros;
  const tipo = tipoEn(q);
  const uno = registroEn(q, vivos);

  // Recordar algo.
  if (/\b(recuerda|recuerdame|recordarme|avisame|recordatorio (para|de))\b/.test(q)) {
    const f = fechaEn(q, d.hoy);
    const que = q
      .replace(f?.trozo ?? "\u0000", " ")
      .replace(/\b(por favor|recuerdame|recuerda|recordarme|avisame|crea(r)?|un|recordatorio)\b/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^(para|de|que|el|la) /, "")
      .replace(/ (para|el|la|en)$/, "");
    if (que) {
      // Se conservan las tildes y mayúsculas de lo que escribió la persona.
      const partes = pregunta.trim().split(/\s+/);
      const inicio = partes.findIndex((p) => normal(p) === que.split(" ")[0]);
      const titulo = mayuscula(inicio >= 0 ? partes.slice(inicio, inicio + que.split(" ").length).join(" ").replace(/[?!.,;]+$/, "") : que).slice(0, 200);
      const fecha = f?.fecha ?? diaLocal(7, new Date(`${d.hoy}T12:00:00`));
      return {
        texto: f ? "Lo dejo así. ¿Lo guardo?" : "No dijiste cuándo, así que propongo en una semana.",
        puntos: [{ icono: uno?.tipo ?? "calendario", titulo, detalle: `${cuandoEs(fecha, d.hoy)}${uno ? `, sobre ${uno.titulo}` : ""}`, href: "/inicio?agenda=1" }],
        acciones: [{ tipo: "recordar", nombre: "Guardar recordatorio", titulo, fecha, registro: uno && uno.clase !== "linea" ? { id: uno.id, clase: uno.clase } : null }],
      };
    }
  }

  // Llevar a CvLAC: el bot trabaja desde la misma respuesta.
  const llevar = /\b(bot|llena\w*|rellena\w*|carga(r|lo|la|me)?|sube(lo|la|me)?|subir\w*|lleva\w*|pasa(?!do|da)\w*|reporta\w*|listos?|preparados?)\b/.test(q) || /\b(copia\w*|pon\w*|registra\w*)\b.*\bcvlac\b/.test(q);
  if (llevar && !/\b(cuant[oa]s?|donde|como (creo|entro|me registro)|soportes?|excel)\b/.test(q)) {
    const familiaQ = familiaEn(q);
    const candidatos = uno ? [uno] : vivos.filter((r) => (!tipo || r.tipo === tipo.clave) && (tipo || !familiaQ || r.familia === familiaQ.clave));
    // Un evento viaja con su ponencia: no se cuenta aparte.
    const listos = porCargar(candidatos.filter((r) => r.estado === "preparado" || r.estado === "actualizar"));
    if (listos.length) {
      return {
        texto: uno ? `«${uno.titulo}» está listo. Lo preparo y tú lo abres en CvLAC.` : `${plural(listos.length, "registro está listo", "registros están listos")}. Elige cuáles llevo.`,
        puntos: [],
        acciones: [],
        bot: listos.slice(0, 12).map((r) => r.id),
      };
    }
    if (uno?.estado === "reportado") return { texto: "Ese ya está en CvLAC. Si lo cambias, te aviso para actualizarlo.", puntos: [puntoDe(uno)], acciones: [] };
    if (uno) return { texto: `Antes de llevarlo le falta: ${uno.faltantes.map(nombreFalta).join(", ")}.`, puntos: [puntoDe(uno)], acciones: [ir("Completarlo", puntoDe(uno).href)] };
    const cerca = candidatos.filter((r) => r.estado === "pendiente").sort((x, y) => x.faltantes.length - y.faltantes.length);
    return {
      texto: cerca.length ? "Ahora no hay nada listo para llevar. Estos son los que están más cerca:" : "No tienes nada por llevar a CvLAC.",
      puntos: cerca.slice(0, 3).map(puntoDe),
      acciones: cerca.length ? [ir("Ver los que faltan", "/registros?estado=pendiente")] : [ir("Agregar un registro", "/registros/nuevo")],
    };
  }

  // Un dato puntual de un registro: «¿cuál es el ISSN de…?».
  if (uno) {
    const tp = tipoPorClave(uno.tipo);
    const campo = tp?.campos.find((c) => c.clave !== tp.campoTitulo && new RegExp(`\\b${normal(c.etiqueta).split(" ")[0]}\\b`).test(q) && normal(c.etiqueta).split(" ")[0]!.length > 2);
    if (campo && !/\bfaltan?\b/.test(q)) {
      const valor = uno.campos[campo.clave];
      return valor
        ? { texto: `${campo.etiqueta}: ${valor}`, puntos: [puntoDe(uno)], acciones: [{ tipo: "copiar", nombre: `Copiar ${campo.etiqueta.toLowerCase()}`, valor }] }
        : { texto: `Ese registro aún no tiene ${campo.etiqueta.toLowerCase()}.`, puntos: [puntoDe(uno)], acciones: [ir("Completarlo", `/registros?abrir=${uno.id}&campo=${campo.clave}`)] };
    }
  }

  // Cómo empezar en CvLAC.
  if (/\b(registrarme|cre\w+ (mi |una )?cuenta|mi cuenta|contrasena|clave|desde cero|inscribirme|no se nada|empezar en cvlac|que es (el )?(cvlac|gruplac))\b/.test(q))
    return { texto: "La guía te lleva paso a paso, con cada pantalla de CvLAC dibujada: crear la cuenta, entrar, recuperar la contraseña y unirte a tu grupo.", puntos: [], acciones: [ir("Abrir la guía de CvLAC", "/guia?tema=cvlac")] };

  // Dónde va o qué pide un tipo.
  if (tipo && /\b(donde|menu|ubicar|ruta|parte)\b/.test(q))
    return { texto: `En CvLAC va en ${tipo.rutaCvlac.replaceAll("›", "y luego")}.`, puntos: vivos.filter((r) => r.tipo === tipo.clave).slice(0, 3).map(puntoDe), acciones: [ir("Ver el mapa de CvLAC", "/guia?tema=cvlac"), ir(`Agregar ${tipo.nombre.toLowerCase()}`, `/registros/nuevo?tipo=${tipo.clave}`)] };
  if (tipo && /\b(pide|piden|necesito|requisitos?|requiere|que lleva|datos)\b/.test(q)) {
    const pide = tipo.campos.filter((c) => c.requerido).map((c) => c.etiqueta);
    return { texto: `${tipo.nombre} pide: ${pide.join(", ")}${tipo.requiereSoporte ? ". Conviene adjuntar un soporte" : ""}.`, puntos: [], acciones: [ir("Agregar uno", `/registros/nuevo?tipo=${tipo.clave}`)] };
  }

  const familia = familiaEn(q);
  const anio = Number(/\b(19|20)\d{2}\b/.exec(q)?.[0]) || null;
  const mira = vivos.filter((r) => (!tipo || r.tipo === tipo.clave) && (tipo || !familia || r.familia === familia.clave) && (!anio || r.anio === anio));
  const deQue = tipo ? ` de tipo ${tipo.nombre.toLowerCase()}` : familia ? ` de ${familia.nombre.toLowerCase()}` : "";
  const cuando = anio ? ` en ${anio}` : "";

  // Soportes.
  if (/\b(soportes?|certificados?|evidencias?|adjunt\w+)\b/.test(q)) {
    const sin = mira.filter((r) => esperaSoporte(r));
    return {
      texto: sin.length ? `${plural(sin.length, "registro espera", "registros esperan")} su soporte${deQue}${cuando}.` : "Ninguno espera soporte.",
      puntos: sin.slice(0, 5).map((r) => ({ ...puntoDe(r), href: `/registros?abrir=${r.id}&campo=_soporte` })),
      acciones: [ir("Ver mis carpetas", "/registros?vista=soportes")],
    };
  }
  // Fechas.
  if (/\b(recordatorios?|agenda|vence\w*|vencid\w+|esta semana|fechas?|pendientes? de hoy)\b/.test(q)) {
    const abiertos = d.recordatorios.filter((x) => !x.completadoEn).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const vencidos = abiertos.filter((x) => x.fecha < d.hoy).length;
    return {
      texto: abiertos.length ? `Tienes ${plural(abiertos.length, "recordatorio", "recordatorios")}${vencidos ? `, ${plural(vencidos, "vencido", "vencidos")}` : ""}.` : "No tienes recordatorios pendientes.",
      puntos: abiertos.slice(0, 5).map((x) => ({ icono: "calendario", titulo: x.titulo, detalle: cuandoEs(x.fecha, d.hoy), href: x.registroId ? `/registros?abrir=${x.registroId}` : "/inicio?agenda=1", ...(x.fecha < d.hoy ? { tono: "vencido" as const } : {}) })),
      acciones: [ir("Abrir la agenda", "/inicio?agenda=1")],
    };
  }
  // Contar.
  if (/\b(cuant[oa]s?|resumen|total|numero de|como voy|avance)\b/.test(q)) {
    const r = resumir(mira.map((x) => x.estado));
    return {
      texto: mira.length ? `Tienes ${plural(mira.length, "registro", "registros")}${deQue}${cuando}: ${r.reportados} en CvLAC, ${r.preparados + r.actualizar} por llevar y ${r.pendientes} por completar.` : `No tienes registros${deQue}${cuando}.`,
      puntos: tipo || anio || familia ? mira.slice(0, 5).map(puntoDe) : [],
      acciones: [ir("Ver mis registros", familia ? `/registros?familia=${familia.clave}` : "/registros")],
    };
  }
  // Lo que falta.
  if (/\b(faltan?|incomplet\w+|completar|bloquead\w+|medicion|convocatoria)\b/.test(q)) {
    if (uno) return { texto: uno.faltantes.length ? `Le falta ${uno.faltantes.map(nombreFalta).join(", ")}.` : "A ese no le falta nada.", puntos: [puntoDe(uno)], acciones: uno.faltantes.length ? [ir("Completarlo", puntoDe(uno).href)] : [ir("Llevarlo a CvLAC", `/copiar?id=${uno.id}`)] };
    const faltan = mira.filter((r) => r.estado === "pendiente").sort((a, b) => a.faltantes.length - b.faltantes.length);
    return {
      texto: faltan.length ? `${plural(faltan.length, "registro está incompleto", "registros están incompletos")}${deQue}${cuando}. Empieza por los que piden menos:` : "No falta nada: todo está completo.",
      puntos: faltan.slice(0, 5).map(puntoDe),
      acciones: faltan.length ? [ir("Ver todos", "/registros?estado=pendiente")] : [ir("Llevar a CvLAC", "/copiar")],
    };
  }
  // Qué sigue.
  if (/\b(que sigue|que hago|por donde|siguiente|hoy|empiezo|prioridad)\b/.test(q)) {
    const tareas = tareasPendientes(vivos, d.recordatorios, d.hoy).slice(0, 4);
    return {
      texto: tareas.length ? "Esto es lo que sigue:" : "Estás al día.",
      puntos: tareas.map((t) => ({ icono: t.icono, titulo: t.accion, detalle: [t.sobre, t.fecha ? cuandoEs(t.fecha, d.hoy) : null].filter(Boolean).join(", "), href: t.href, ...(t.vencida ? { tono: "vencido" as const } : {}) })),
      acciones: tareas[0] ? [ir(tareas[0].boton, tareas[0].href)] : [ir("Agregar un registro", "/registros/nuevo")],
    };
  }
  // Cómo se usa.
  if (/\b(importar|excel|hoja de calculo)\b/.test(q)) return { texto: "Sube tu hoja tal como está. Trayecta reconoce las columnas y tú confirmas.", puntos: [], acciones: [ir("Importar Excel", "/importar"), ir("Exportar el mío", "/api/registros/exportar")] };
  if (/\b(agregar|nuevo|registrar|anadir|crear)\b/.test(q)) return { texto: tipo ? `Agreguemos ${tipo.nombre.toLowerCase()}.` : "Elige qué hiciste y escribe el título. Lo demás lo completas después.", puntos: [], acciones: [ir("Agregar", tipo ? `/registros/nuevo?tipo=${tipo.clave}` : "/registros/nuevo")] };

  if (uno) return { texto: "Encontré esto:", puntos: [puntoDe(uno)], acciones: [ir("Abrirlo", `/registros?abrir=${uno.id}`)] };
  if (tipo && mira.length) return { texto: `Tienes ${plural(mira.length, "registro", "registros")}${deQue}${cuando}.`, puntos: mira.slice(0, 5).map(puntoDe), acciones: [ir("Agregar otro", `/registros/nuevo?tipo=${tipo.clave}`)] };
  return null;
}

/** Preguntas que sí tienen algo que mostrar hoy. */
export function sugerencias(d: Datos): string[] {
  const s: string[] = [];
  if (d.registros.some((r) => r.estado === "pendiente")) s.push("¿Qué me falta para la próxima medición?");
  if (d.registros.some((r) => r.estado === "preparado" || r.estado === "actualizar")) s.push("Llena mi CvLAC con lo que está listo");
  if (d.registros.some((r) => esperaSoporte(r))) s.push("¿Cuáles no tienen soporte?");
  if (d.recordatorios.some((r) => !r.completadoEn)) s.push("¿Qué vence esta semana?");
  s.push("¿Dónde va una ponencia en CvLAC?", "Recuérdame revisar mi CvLAC el viernes", "¿Cómo creo mi cuenta en CvLAC?");
  return s.slice(0, 4);
}

export const NOMBRES_DE_TIPOS = TIPOS.map((t) => `${t.nombre}: ${t.rutaCvlac}`).join("\n");

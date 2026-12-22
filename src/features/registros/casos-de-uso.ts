import "@/server/solo-servidor";

import { sql } from "drizzle-orm";
import { count, eq, and, isNotNull } from "drizzle-orm";

import { analizar } from "@/features/auth/analizar";
import type { Checklist } from "@/features/comun/checklist";
import type { TipoRegistro as ClaseLigable } from "@/features/comun/registros";
import * as experiencias from "@/features/experiencia/casos-de-uso";
import { esquemaExperiencia } from "@/features/experiencia/validaciones";
import * as formaciones from "@/features/formacion/casos-de-uso";
import { esquemaFormacion } from "@/features/formacion/validaciones";
import * as idiomas from "@/features/idiomas/casos-de-uso";
import { esquemaIdioma } from "@/features/idiomas/validaciones";
import * as lineas from "@/features/lineas/casos-de-uso";
import { esquemaLinea } from "@/features/lineas/validaciones";
import * as productos from "@/features/productos/casos-de-uso";
import { esquemaProducto } from "@/features/productos/validaciones";
import * as proyectos from "@/features/proyectos/casos-de-uso";
import { esquemaProyecto } from "@/features/proyectos/validaciones";
import * as publicaciones from "@/features/publicaciones/casos-de-uso";
import { esquemaPublicacion } from "@/features/publicaciones/validaciones";
import { cerrarPorMotivo } from "@/features/recordatorios/casos-de-uso";
import {
  CAMPO_PADRE,
  codigoRegistro,
  esperaSoporte,
  SOPORTE,
  TIPOS,
  tipoPorClave,
  type Clase,
  type Estado,
  type Faltante,
  type TipoRegistro,
} from "@/features/registros/catalogo";
import { aEntrada, deFila, errorDeCampo, type Fila } from "@/features/registros/conversion";
import type { Contexto } from "@/server/operacion";
import { evidencia, experiencia, formacion, idioma, lineaInvestigacion, producto, proyecto, publicacion } from "@/server/db/schema";
import { ErrorNoEncontrado, ErrorValidacion } from "@/server/errors";

/**
 * Registros: una sola vista sobre las siete tablas de la trayectoria.
 *
 * Esta capa NO guarda nada por su cuenta. Lee y escribe con los casos de uso de
 * cada categoría, así que validación, cupos, propiedad y checklist son los
 * mismos para cualquier pantalla. Lo suyo es traducir el formato, el estado
 * «actualizar» y juntar los conteos.
 */
export interface RegistroVista {
  id: string;
  codigo: string;
  /** Tabla en la que vive: sirve para ligar soportes y recordatorios. */
  clase: Clase;
  tipo: string;
  familia: string;
  titulo: string;
  anio: number | null;
  campos: Record<string, string>;
  estado: Estado;
  /** Lo que CvLAC exige y aún no está. */
  faltantes: Faltante[];
  /** Lo que conviene tener, el soporte incluido. No impide llevarlo. */
  recomendados: Faltante[];
  evidencias: number;
  /** El registro que lo contiene, como el evento de una ponencia. */
  padreId: string | null;
  /** Cuántos registros contiene. */
  hijos: number;
  reportadoEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
}

const NO_EXISTE = "El registro no existe.";

/** Lo que tienen en común las filas que devuelven los casos de uso de cada categoría. */
type FilaComun = Fila & { id: string; creadoEn: Date; actualizadoEn: Date; reportadoEn?: Date | null; checklist?: Checklist; padreId?: string | null };

const TIPO_DE = new Map(TIPOS.map((t) => [`${t.clase}/${t.variante ?? ""}`, t]));

function tipoDeFila(clase: Clase, fila: FilaComun): TipoRegistro | undefined {
  const variante = clase === "publicacion" || clase === "producto" ? String(fila.tipo) : clase === "formacion" ? String(fila.clase) : "";
  return TIPO_DE.get(`${clase}/${variante}`);
}

function anioDe(clase: Clase, fila: FilaComun): number | null {
  if (typeof fila.anio === "number") return fila.anio;
  const fecha = (clase === "formacion" ? (fila.fechaGraduacion ?? fila.fechaInicio) : fila.fechaInicio) as string | null | undefined;
  return fecha ? Number(fecha.slice(0, 4)) : null;
}

interface Alrededor {
  evidencias: Map<string, number>;
  hijos: Map<string, number>;
  titulos: Map<string, string>;
}

function aVista(clase: Clase, fila: FilaComun, { evidencias, hijos, titulos }: Alrededor): RegistroVista | null {
  const t = tipoDeFila(clase, fila);
  // Un tipo retirado del catálogo conserva sus datos, pero no hay cómo pintarlo.
  if (!t) return null;
  const campos = deFila(t, fila);
  const padreId = fila.padreId ?? null;
  if (padreId) campos[CAMPO_PADRE] = titulos.get(padreId) ?? "";

  const lista = fila.checklist?.faltantes ?? [];
  // El mes se escribe junto al año: a la persona se le pide la fecha.
  const aFaltante = (f: (typeof lista)[number]): Faltante => (clase === "publicacion" && f.campo === "mes" ? { clave: "fecha", etiqueta: "Mes de publicación" } : { clave: f.campo, etiqueta: t.campos.find((c) => c.clave === f.campo)?.etiqueta ?? f.etiqueta });
  const faltantes = lista.filter((f) => f.obligatorio).map(aFaltante);
  const recomendados = lista.filter((f) => !f.obligatorio).map(aFaltante);
  const cuantas = evidencias.get(fila.id) ?? 0;
  if (esperaSoporte({ tipo: t.clave, evidencias: cuantas })) recomendados.push({ clave: SOPORTE, etiqueta: "Soporte" });

  const reportadoEn = fila.reportadoEn ?? null;
  const estado: Estado = reportadoEn
    ? // Marcar no cambia `actualizadoEn`: si es posterior, el contenido cambió después.
      fila.actualizadoEn > reportadoEn
      ? "actualizar"
      : "reportado"
    : faltantes.length
      ? "pendiente"
      : "preparado";

  return {
    id: fila.id,
    codigo: codigoRegistro(fila.id),
    clase,
    tipo: t.clave,
    familia: t.familia,
    titulo: campos[t.campoTitulo] ?? "",
    anio: anioDe(clase, fila),
    campos,
    estado,
    faltantes,
    recomendados,
    evidencias: cuantas,
    padreId,
    hijos: hijos.get(fila.id) ?? 0,
    reportadoEn: reportadoEn?.toISOString() ?? null,
    creadoEn: fila.creadoEn.toISOString(),
    actualizadoEn: fila.actualizadoEn.toISOString(),
  };
}

const LIGADA = sql<string>`coalesce(${evidencia.publicacionId}, ${evidencia.formacionId}, ${evidencia.experienciaId}, ${evidencia.proyectoId}, ${evidencia.idiomaId}, ${evidencia.productoId})`;

async function contarEvidencias({ db, usuarioId }: Contexto): Promise<Map<string, number>> {
  const filas = await db
    .select({ id: LIGADA, total: count() })
    .from(evidencia)
    .where(and(eq(evidencia.propietarioId, usuarioId), isNotNull(evidencia.confirmadaEn)))
    .groupBy(LIGADA);
  return new Map(filas.map((f) => [f.id, f.total]));
}

/** Todos los registros de la cuenta, del cambio más reciente al más antiguo. */
export async function listarRegistros(ctx: Contexto): Promise<RegistroVista[]> {
  const [pub, form, exp, proy, idi, lin, prod, evidencias] = await Promise.all([
    publicaciones.listarPublicaciones(ctx),
    formaciones.listarFormacion(ctx),
    experiencias.listarExperiencia(ctx),
    proyectos.listarProyectos(ctx),
    idiomas.listarIdiomas(ctx),
    lineas.listarLineas(ctx),
    productos.listarProductos(ctx),
    contarEvidencias(ctx),
  ]);
  const hijos = new Map<string, number>();
  for (const p of prod.productos) if (p.padreId) hijos.set(p.padreId, (hijos.get(p.padreId) ?? 0) + 1);
  const alrededor: Alrededor = { evidencias, hijos, titulos: new Map(prod.productos.map((p) => [p.id, p.titulo])) };
  const de = (clase: Clase, filas: readonly object[]) => filas.flatMap((f) => aVista(clase, f as FilaComun, alrededor) ?? []);
  return [
    ...de("publicacion", pub.publicaciones),
    ...de("formacion", form.formaciones),
    ...de("experiencia", exp.experiencias),
    ...de("proyecto", proy.proyectos),
    ...de("idioma", idi.idiomas),
    ...de("linea", lin),
    ...de("producto", prod.productos),
  ].sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn) || a.id.localeCompare(b.id));
}

export async function obtenerRegistro(ctx: Contexto, id: string): Promise<RegistroVista> {
  const vista = (await listarRegistros(ctx)).find((r) => r.id === id);
  // Lo ajeno es indistinguible de lo inexistente.
  if (!vista) throw new ErrorNoEncontrado(NO_EXISTE);
  return vista;
}

/** En qué tabla vive un registro propio. Las pantallas solo conocen su id. */
export async function claseDe({ db, usuarioId }: Contexto, id: string): Promise<Clase> {
  const parte = (clase: Clase, t: typeof publicacion | typeof formacion | typeof experiencia | typeof proyecto | typeof idioma | typeof lineaInvestigacion | typeof producto) =>
    sql`select ${sql.raw(`'${clase}'`)} as clase from ${t} where ${t.id} = ${id} and ${t.propietarioId} = ${usuarioId}`;
  const { rows } = await db.execute<{ clase: Clase }>(
    sql.join(
      [parte("publicacion", publicacion), parte("formacion", formacion), parte("experiencia", experiencia), parte("proyecto", proyecto), parte("idioma", idioma), parte("linea", lineaInvestigacion), parte("producto", producto)],
      sql` union all `,
    ),
  );
  const [fila] = rows;
  if (!fila) throw new ErrorNoEncontrado(NO_EXISTE);
  return fila.clase;
}

/** Para ligar un soporte o un recordatorio. Las líneas no los admiten. */
export async function claseLigable(ctx: Contexto, id: string): Promise<ClaseLigable> {
  const clase = await claseDe(ctx, id);
  if (clase === "linea") throw new ErrorValidacion("Una línea de investigación no lleva soportes ni recordatorios.", { registroId: ["Elige otro registro."] });
  return clase;
}

export interface NuevoRegistro {
  tipo: string;
  campos: Record<string, string>;
}

/** Valida y traduce los errores a los campos del formulario; `prefijo` los indexa por fila al importar. */
async function conErrores<T>(t: TipoRegistro, prefijo: string, hacer: () => Promise<T>): Promise<T> {
  try {
    return await hacer();
  } catch (error) {
    if (!(error instanceof ErrorValidacion)) throw error;
    const errores: Record<string, string[]> = {};
    for (const [clave, mensajes] of Object.entries(error.errores)) {
      const k = `${prefijo}${errorDeCampo(t, clave)}`;
      errores[k] = [...(errores[k] ?? []), ...mensajes];
    }
    throw new ErrorValidacion(error.message, errores);
  }
}

function tipoValido(clave: string, prefijo = ""): TipoRegistro {
  const t = tipoPorClave(clave);
  if (!t) throw new ErrorValidacion("Revisa los datos del formulario.", { [`${prefijo}tipo`]: ["Elige un tipo de registro."] });
  return t;
}

const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** El registro que contiene al nuevo: uno propio con ese nombre, o uno recién creado. */
async function padreDe(ctx: Contexto, t: TipoRegistro, nombre: string): Promise<string | null> {
  if (!t.dentroDe) return null;
  const padre = tipoPorClave(t.dentroDe)!;
  if (!nombre.trim()) throw new ErrorValidacion("Revisa los datos del formulario.", { padreId: [`Escribe a qué ${padre.nombre.toLowerCase()} pertenece.`] });
  const { productos: todos } = await productos.listarProductos(ctx);
  const propio = todos.find((p) => p.tipo === t.dentroDe && plano(p.titulo) === plano(nombre));
  if (propio) return propio.id;
  const nuevo = await productos.crearProducto(ctx, analizar(esquemaProducto, { tipo: t.dentroDe, titulo: nombre.trim(), campos: {} }));
  return nuevo.id;
}

async function insertar(ctx: Contexto, t: TipoRegistro, campos: Record<string, string>): Promise<string> {
  const entrada = aEntrada(t, campos);
  switch (t.clase) {
    case "publicacion":
      return (await publicaciones.crearPublicacion(ctx, analizar(esquemaPublicacion, entrada))).id;
    case "formacion":
      return (await formaciones.crearFormacion(ctx, analizar(esquemaFormacion, entrada))).id;
    case "experiencia":
      return (await experiencias.crearExperiencia(ctx, analizar(esquemaExperiencia, entrada))).id;
    case "proyecto":
      return (await proyectos.crearProyecto(ctx, analizar(esquemaProyecto, entrada))).id;
    case "idioma":
      return (await idiomas.crearIdioma(ctx, analizar(esquemaIdioma, entrada))).id;
    case "linea":
      return (await lineas.crearLinea(ctx, analizar(esquemaLinea, entrada))).id;
    case "producto": {
      const datos = analizar(esquemaProducto, entrada);
      return (await productos.crearProducto(ctx, { ...datos, padreId: await padreDe(ctx, t, campos[CAMPO_PADRE] ?? "") })).id;
    }
  }
}

/** Todo o nada: si falla el registro, tampoco queda el evento que se creó para él. */
const enTransaccion = <T>(ctx: Contexto, hacer: (dentro: Contexto) => Promise<T>): Promise<T> =>
  ctx.db.transaction((tx) => hacer({ ...ctx, db: tx as unknown as Contexto["db"] }));

export async function crearRegistro(ctx: Contexto, { tipo, campos }: NuevoRegistro): Promise<RegistroVista> {
  const t = tipoValido(tipo);
  const id = await conErrores(t, "", () => enTransaccion(ctx, (dentro) => insertar(dentro, t, campos)));
  return obtenerRegistro(ctx, id);
}

/**
 * Importa filas ya clasificadas por tipo: entran todas o ninguna. Es una sola
 * escritura para el límite por minuto, y cada fila respeta su cupo.
 */
export async function importarRegistros(ctx: Contexto, filas: NuevoRegistro[]): Promise<{ importados: number }> {
  await enTransaccion(ctx, async (dentro) => {
    for (const [i, fila] of filas.entries()) {
      const prefijo = `filas.${i}.`;
      const t = tipoValido(fila.tipo, prefijo);
      await conErrores(t, prefijo, () => insertar(dentro, t, fila.campos));
    }
  });
  return { importados: filas.length };
}

/** Las claves ausentes no se tocan; un valor vacío borra el campo. */
export async function actualizarRegistro(ctx: Contexto, id: string, cambios: Record<string, string>): Promise<RegistroVista> {
  const actual = await obtenerRegistro(ctx, id);
  const t = tipoPorClave(actual.tipo)!;
  const campos = { ...actual.campos };
  for (const c of t.campos) if (!c.fijo && cambios[c.clave] !== undefined) campos[c.clave] = cambios[c.clave]!.trim();
  // Guardar sin cambios no debe dejar el registro «por actualizar».
  if (t.campos.every((c) => (campos[c.clave] ?? "") === (actual.campos[c.clave] ?? ""))) return actual;

  await conErrores(t, "", async () => {
    const entrada = aEntrada(t, campos);
    switch (t.clase) {
      case "publicacion":
        return publicaciones.actualizarPublicacion(ctx, id, analizar(esquemaPublicacion, entrada));
      case "formacion":
        return formaciones.actualizarFormacion(ctx, id, analizar(esquemaFormacion, entrada));
      case "experiencia":
        return experiencias.actualizarExperiencia(ctx, id, analizar(esquemaExperiencia, entrada));
      case "proyecto":
        return proyectos.actualizarProyecto(ctx, id, analizar(esquemaProyecto, entrada));
      case "idioma":
        return idiomas.actualizarIdioma(ctx, id, analizar(esquemaIdioma, entrada));
      case "linea":
        return lineas.actualizarLinea(ctx, id, analizar(esquemaLinea, entrada));
      case "producto":
        return productos.actualizarProducto(ctx, id, analizar(esquemaProducto, entrada));
    }
  });
  const nuevo = await obtenerRegistro(ctx, id);
  if (nuevo.clase !== "linea" && nuevo.estado !== "pendiente") await cerrarPorMotivo(ctx, nuevo.clase, id, "campos");
  return nuevo;
}

/** Borra también los registros que contiene y los archivos de todos. */
export async function borrarRegistro(ctx: Contexto, id: string): Promise<{ eliminado: true }> {
  switch (await claseDe(ctx, id)) {
    case "publicacion":
      await publicaciones.borrarPublicacion(ctx, id);
      break;
    case "formacion":
      await formaciones.borrarFormacion(ctx, id);
      break;
    case "experiencia":
      await experiencias.borrarExperiencia(ctx, id);
      break;
    case "proyecto":
      await proyectos.borrarProyecto(ctx, id);
      break;
    case "idioma":
      await idiomas.borrarIdioma(ctx, id);
      break;
    case "linea":
      await lineas.borrarLinea(ctx, id);
      break;
    case "producto":
      await productos.borrarProducto(ctx, id);
      break;
  }
  return { eliminado: true };
}

async function marcar(ctx: Contexto, clase: Clase, id: string, si: boolean): Promise<void> {
  switch (clase) {
    case "publicacion":
      return void (await publicaciones.marcarReportada(ctx, id, si));
    case "formacion":
      return void (await formaciones.marcarFormacionReportada(ctx, id, si));
    case "experiencia":
      return void (await experiencias.marcarExperienciaReportada(ctx, id, si));
    case "proyecto":
      return void (await proyectos.marcarProyectoReportado(ctx, id, si));
    case "idioma":
      return void (await idiomas.marcarIdiomaReportado(ctx, id, si));
    case "linea":
      return void (await lineas.marcarLineaReportada(ctx, id, si));
    case "producto":
      return void (await productos.marcarReportado(ctx, id, si));
  }
}

/** Marca como cargado en CvLAC. Si cambió después de la marca anterior, la fecha se renueva. */
export async function marcarReportado(ctx: Contexto, id: string): Promise<RegistroVista> {
  const clase = await claseDe(ctx, id);
  const actual = await obtenerRegistro(ctx, id);
  await enTransaccion(ctx, async (dentro) => {
    // Volver a marcar conserva la fecha original, así que antes se quita.
    if (actual.estado === "actualizar") await marcar(dentro, clase, id, false);
    await marcar(dentro, clase, id, true);
    if (clase !== "linea") await cerrarPorMotivo(dentro, clase, id, "reporte");
  });
  return obtenerRegistro(ctx, id);
}

export async function deshacerReporte(ctx: Contexto, id: string): Promise<RegistroVista> {
  await marcar(ctx, await claseDe(ctx, id), id, false);
  return obtenerRegistro(ctx, id);
}

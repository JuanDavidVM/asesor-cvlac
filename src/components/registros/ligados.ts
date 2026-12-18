import { NOMBRES_TIPO_REGISTRO, TIPOS_REGISTRO, type RegistroLigado, type TipoRegistro } from "@/features/comun/registros";

/**
 * Registros a los que se ligan recordatorios y evidencias, vistos desde las
 * pantallas. Módulo puro.
 */
export type OpcionRegistro = RegistroLigado;

const RUTAS: Record<TipoRegistro, string> = {
  publicacion: "/publicaciones",
  formacion: "/trayectoria/formacion",
  experiencia: "/trayectoria/experiencia",
  proyecto: "/trayectoria/proyectos",
  idioma: "/trayectoria/idiomas",
  producto: "/produccion",
};

/** Pantalla de edición del registro. */
export function rutaRegistro(tipo: TipoRegistro, id: string): string {
  return `${RUTAS[tipo]}/${id}`;
}

/** Valor de un `<option>`: `tipo:id`. */
export function valorOpcion(registro: { tipo: TipoRegistro; id: string }): string {
  return `${registro.tipo}:${registro.id}`;
}

/** Lo contrario de `valorOpcion`; vacío o desconocido es «sin registro». */
export function leerOpcion(valor: string): { registroTipo: TipoRegistro; registroId: string } | null {
  const [tipo, id] = valor.split(":");
  if (!tipo || !id || !(TIPOS_REGISTRO as readonly string[]).includes(tipo)) return null;
  return { registroTipo: tipo as TipoRegistro, registroId: id };
}

/** Las opciones por categoría, en el orden de `TIPOS_REGISTRO`, sin categorías vacías. */
export function agruparOpciones(opciones: readonly OpcionRegistro[]): { tipo: TipoRegistro; nombre: string; opciones: OpcionRegistro[] }[] {
  return TIPOS_REGISTRO.map((tipo) => ({
    tipo,
    nombre: NOMBRES_TIPO_REGISTRO[tipo],
    opciones: opciones
      .filter((o) => o.tipo === tipo)
      .sort((a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" })),
  })).filter((g) => g.opciones.length > 0);
}

/** `Formación · Maestría en Ciencias`. */
export function nombreRegistro(registro: RegistroLigado): string {
  return `${NOMBRES_TIPO_REGISTRO[registro.tipo]} · ${registro.titulo}`;
}

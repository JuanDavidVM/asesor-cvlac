/**
 * Las categorías de registros a las que se puede ligar un recordatorio o una
 * evidencia (Entrega 3). Módulo puro.
 */
export const TIPOS_REGISTRO = ["publicacion", "formacion", "experiencia", "proyecto", "idioma", "producto"] as const;
export type TipoRegistro = (typeof TIPOS_REGISTRO)[number];

export const NOMBRES_TIPO_REGISTRO: Record<TipoRegistro, string> = {
  publicacion: "Publicación",
  formacion: "Formación",
  experiencia: "Experiencia",
  proyecto: "Proyecto",
  idioma: "Idioma",
  producto: "Producto",
};

/** Referencia a un registro propio, con el texto con que se reconoce en pantalla. */
export interface RegistroLigado {
  tipo: TipoRegistro;
  id: string;
  titulo: string;
}

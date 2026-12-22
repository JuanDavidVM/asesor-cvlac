/**
 * Cómo se describe un tipo de producto del catálogo (Entrega 5). Módulo puro:
 * lo usan el servidor (validación y checklist) y las pantallas (formulario).
 *
 * Cada tipo sale de su formulario real de CvLAC (docs/referencia-cvlac.md). La
 * `cvlac` de un campo dice si CvLAC lo marca con asterisco (`obligatorio`) o si
 * conviene tenerlo (`recomendado`): de ahí sale el checklist. Para guardar en
 * Trayecta basta con el título.
 */

/** Familias, en el orden del menú de Producción. */
export const FAMILIAS = {
  bibliografica: "Producción bibliográfica",
  circulacion: "Circulación de conocimiento especializado",
  divulgacion: "Divulgación pública de la ciencia",
  tecnica: "Producción técnica y tecnológica",
  apropiacion: "Apropiación social del conocimiento",
  creacion: "Investigación + creación",
  formacion: "Actividades de formación",
  evaluacion: "Actividades como evaluador",
  otros: "Otros datos y reconocimientos",
} as const;
export type Familia = keyof typeof FAMILIAS;

export interface Opcion {
  valor: string;
  nombre: string;
}

interface CampoBase {
  /** Clave en `campos`, en camelCase. */
  clave: string;
  etiqueta: string;
  /** Lo que pide CvLAC: con asterisco (`obligatorio`) o conveniente (`recomendado`). */
  cvlac?: "obligatorio" | "recomendado";
  ayuda?: string;
  /**
   * Solo aplica cuando otro campo (una `lista`) tiene ese valor, como la
   * información del registro de un software con «El producto tiene: Registro».
   * Si no aplica, no se muestra, no entra en el checklist y no se guarda.
   */
  cuando?: { campo: string; valor: string };
}

export type Campo = CampoBase &
  (
    | { tipo: "texto"; max?: number }
    | { tipo: "texto_largo"; max?: number }
    /** Opciones conocidas: solo se admiten esas. */
    | { tipo: "lista"; opciones: readonly Opcion[] }
    /**
     * Lista de CvLAC cuyas opciones no se vieron en las capturas: texto libre,
     * con sugerencias si se conoce alguna. No se inventan opciones.
     */
    | { tipo: "lista_abierta"; sugerencias?: readonly string[] }
    /** Selección múltiple de opciones conocidas. */
    | { tipo: "varios"; opciones: readonly Opcion[] }
    /** `AAAA` o `AAAA-MM`; `despuesDe` es otro año-mes que no puede ser posterior. */
    | { tipo: "anio_mes"; despuesDe?: string }
    /** `AAAA-MM-DD`; `despuesDe` es otra fecha que no puede ser posterior. */
    | { tipo: "fecha"; despuesDe?: string }
    | { tipo: "numero"; min?: number; max?: number }
    | { tipo: "si_no" }
    | { tipo: "url" }
    | { tipo: "doi" }
    | { tipo: "isbn" }
    | { tipo: "issn" }
    /** Personas como «Apellidos, Nombres», en orden: coautores, participantes. */
    | { tipo: "personas"; max?: number }
    /** Lista de textos cortos: palabras clave, áreas, disciplinas. */
    | { tipo: "textos"; max?: number; largo?: number }
  );

export type TipoCampo = Campo["tipo"];

export interface TipoProducto {
  /** Clave estable en la base: no cambiarla una vez publicada. */
  clave: string;
  nombre: string;
  familia: Familia;
  /** Dónde está en CvLAC. */
  ruta: string;
  titulo: { etiqueta: string; max?: number };
  /** Campo de tipo fecha o año-mes que da el año y el mes del producto. */
  fecha?: string;
  campos: readonly Campo[];
  /** Tipos que se registran dentro de este, como los productos de un evento. */
  hijos?: readonly string[];
  /** Si existe, el producto solo se crea dentro de un producto de este tipo. */
  dentroDe?: string;
  /** Documentos que CvLAC pide adjuntar; en Trayecta van como evidencias. */
  soportes?: readonly string[];
  /** Advertencia para quien lo llena, p. ej. campos que aún no se han visto en CvLAC. */
  nota?: string;
}

/** Si el campo aplica con estos valores (ver `cuando`). */
export function aplica(campo: Campo, campos: Readonly<Record<string, unknown>>): boolean {
  return !campo.cuando || campos[campo.cuando.campo] === campo.cuando.valor;
}

/** Ayuda de los campos que en CvLAC se eligen con un buscador. */
export const AYUDA_BUSCADOR = "En CvLAC se elige con su buscador: escríbelo como lo vas a buscar allí.";

/** Lo que CvLAC pide tras guardar casi todos los productos. */
export const CAMPOS_DESPUES_DE_GUARDAR: readonly Campo[] = [
  { clave: "coautores", etiqueta: "Coautores", tipo: "personas", cvlac: "recomendado", ayuda: "«Apellidos, Nombres», en orden. Inclúyete." },
  { clave: "palabrasClave", etiqueta: "Palabras clave", tipo: "textos", max: 20, largo: 120 },
  { clave: "areasConocimiento", etiqueta: "Áreas de conocimiento", tipo: "textos", max: 10, largo: 200 },
  { clave: "reconocimientos", etiqueta: "Reconocimientos", tipo: "textos", max: 20, largo: 300 },
];

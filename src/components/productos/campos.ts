import { aEntrada, desdeRegistro, type CampoFormulario, type Valores } from "@/components/registros/campos";
import type { Campo, TipoProducto } from "@/features/productos/catalogo";
import { MAXIMO_TITULO } from "@/features/productos/limites";

/**
 * Del catálogo al formulario compartido de registros, y de vuelta. Módulo puro:
 * las reglas siguen en el servidor (`features/productos/validaciones`).
 */
const CLASE: Record<Campo["tipo"], CampoFormulario["clase"]> = {
  texto: "texto",
  texto_largo: "largo",
  lista: "opcion",
  lista_abierta: "texto",
  varios: "roles",
  anio_mes: "mes-anio",
  fecha: "fecha",
  numero: "numero",
  si_no: "si-no",
  url: "texto",
  doi: "texto",
  isbn: "texto",
  issn: "texto",
  personas: "lista",
  textos: "lista",
};

const AYUDA: Partial<Record<Campo["tipo"], string>> = {
  doi: "Como 10.1145/1067268.",
  isbn: "Como 978-958-15481-8-8.",
  issn: "Como 1234-567X.",
  personas: "Una por línea, como «Apellidos, Nombres».",
  textos: "Uno por línea, en orden de importancia.",
};

function maximo(c: Campo): number | undefined {
  if (c.tipo === "texto" || c.tipo === "texto_largo") return c.max;
  if (c.tipo === "lista_abierta") return 200;
  return undefined;
}

/** Los campos del formulario de un tipo: primero el título, como en CvLAC. */
export function camposDeTipo(tipo: TipoProducto): CampoFormulario[] {
  const titulo: CampoFormulario = { clave: "titulo", etiqueta: tipo.titulo.etiqueta, clase: "texto", maximo: tipo.titulo.max ?? MAXIMO_TITULO };
  return [
    titulo,
    ...tipo.campos.map((c): CampoFormulario => {
      const ayuda = c.ayuda ?? AYUDA[c.tipo];
      const tope = maximo(c);
      return {
        clave: c.clave,
        etiqueta: c.etiqueta,
        clase: CLASE[c.tipo],
        ...(tope ? { maximo: tope } : {}),
        ...(ayuda ? { ayuda } : {}),
        ...(c.tipo === "lista" || c.tipo === "varios" ? { opciones: c.opciones.map((o) => ({ valor: o.valor, texto: o.nombre })) } : {}),
      };
    }),
  ];
}

/** Sugerencias de las listas cuyas opciones de CvLAC no se conocen completas. */
export function sugerenciasDe(tipo: TipoProducto): Record<string, string[]> {
  return Object.fromEntries(tipo.campos.flatMap((c) => (c.tipo === "lista_abierta" && c.sugerencias?.length ? [[c.clave, [...c.sugerencias]]] : [])));
}

/** Lo escrito, como lo espera `crearProducto` o `actualizarProducto`. */
export function entradaProducto(tipo: TipoProducto, valores: Valores, padreId: string | null) {
  const { titulo, ...campos } = aEntrada(camposDeTipo(tipo), valores);
  // Una casilla sin marcar no dice «no»: dice que no se ha contestado.
  for (const c of tipo.campos) if (c.tipo === "si_no" && campos[c.clave] === false) delete campos[c.clave];
  return { tipo: tipo.clave, padreId, titulo, campos };
}

/** Valores del formulario a partir de un producto guardado. */
export function valoresDeProducto(tipo: TipoProducto, producto: { titulo: string; campos: Record<string, unknown> }): Valores {
  return desdeRegistro(camposDeTipo(tipo), { ...producto.campos, titulo: producto.titulo });
}

/** Lo escrito, como lo evalúa el checklist en vivo. */
export function camposEvaluables(tipo: TipoProducto, valores: Valores): Record<string, unknown> {
  return entradaProducto(tipo, valores, null).campos;
}

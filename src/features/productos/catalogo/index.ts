import { FAMILIAS, type Familia, type TipoProducto } from "./definiciones";
import { TIPOS_APROPIACION } from "./apropiacion";
import { TIPOS_BIBLIOGRAFICA } from "./bibliografica";
import { TIPOS_CIRCULACION } from "./circulacion";
import { TIPOS_CREACION } from "./creacion";
import { TIPOS_DIVULGACION } from "./divulgacion";
import { TIPOS_EVENTO_CATALOGO } from "./evento";
import { TIPOS_EVALUACION, TIPOS_FORMACION } from "./formacion";
import { TIPOS_OTROS } from "./otros";
import { TIPOS_TECNICA } from "./tecnica";

export * from "./definiciones";
export { PARTICIPACION_INSTITUCION, ROLES_EVENTO, SUBTIPOS_PRESENTACION, TIPOS_EVENTO } from "./evento";

/**
 * El catálogo completo. Para añadir un tipo: describirlo en un archivo de su
 * familia y sumarlo aquí. No hace falta migración; las pruebas del catálogo
 * comprueban que esté bien formado.
 */
export const TIPOS_PRODUCTO: readonly TipoProducto[] = [
  ...TIPOS_BIBLIOGRAFICA,
  ...TIPOS_EVENTO_CATALOGO,
  ...TIPOS_CIRCULACION,
  ...TIPOS_DIVULGACION,
  ...TIPOS_TECNICA,
  ...TIPOS_APROPIACION,
  ...TIPOS_CREACION,
  ...TIPOS_FORMACION,
  ...TIPOS_EVALUACION,
  ...TIPOS_OTROS,
];

const PORCLAVE = new Map(TIPOS_PRODUCTO.map((t) => [t.clave, t]));

/** El tipo con esa clave, o `undefined` si no existe. */
export function tipoProducto(clave: string): TipoProducto | undefined {
  return PORCLAVE.get(clave);
}

/** Los tipos que se crean sueltos (no dentro de otro), por familia y en orden. */
export function tiposPorFamilia(): { familia: Familia; nombre: string; tipos: TipoProducto[] }[] {
  return (Object.keys(FAMILIAS) as Familia[])
    .map((familia) => ({
      familia,
      nombre: FAMILIAS[familia],
      tipos: TIPOS_PRODUCTO.filter((t) => t.familia === familia && !t.dentroDe),
    }))
    .filter((f) => f.tipos.length > 0);
}

/** Los tipos que se pueden registrar dentro de un producto de este tipo. */
export function tiposHijos(clave: string): TipoProducto[] {
  return (tipoProducto(clave)?.hijos ?? []).map((h) => tipoProducto(h)).filter((t): t is TipoProducto => Boolean(t));
}

import { evaluar, type Checklist, type ValorChecklist } from "@/features/comun/checklist";
import { aplica, tipoProducto } from "@/features/productos/catalogo";

/**
 * Checklist de los productos del catálogo (HU-10). Módulo puro. Las reglas son
 * las del catálogo: obligatorios los campos que CvLAC marca con asterisco,
 * recomendados los que conviene tener. Al cambiar el catálogo cambia el
 * checklist, sin migración.
 */
export function evaluarProducto(p: {
  tipo: string;
  campos: Record<string, unknown>;
  reportadoEn: Date | null;
}): Checklist {
  const tipo = tipoProducto(p.tipo);
  // Un tipo retirado del catálogo no puede evaluarse: se muestra como pendiente sin faltantes.
  if (!tipo) return { estado: p.reportadoEn ? "reportado" : "pendiente", faltantes: [] };
  const vigentes = tipo.campos.filter((c) => aplica(c, p.campos));
  const obligatorios = vigentes.filter((c) => c.cvlac === "obligatorio").map((c) => c.clave);
  const recomendados = vigentes.filter((c) => c.cvlac === "recomendado").map((c) => c.clave);
  const etiquetas = Object.fromEntries(tipo.campos.map((c) => [c.clave, c.etiqueta]));
  return evaluar({ obligatorios, recomendados }, etiquetas, p.campos as Record<string, ValorChecklist>, p.reportadoEn);
}

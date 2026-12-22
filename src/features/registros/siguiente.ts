import type { Estado, Faltante } from "@/features/registros/catalogo";

/**
 * Qué sigue por hacer, en orden. Módulo puro: Inicio lo usa para mostrar una
 * sola tarea grande y las tres que vienen después.
 */
export interface RegistroParaTarea {
  id: string;
  codigo: string;
  tipo: string;
  titulo: string;
  estado: Estado;
  faltantes: Faltante[];
  actualizadoEn: string;
}

export interface RecordatorioParaTarea {
  id: string;
  titulo: string;
  fecha: string;
  registroId: string | null;
  completadoEn: string | null;
}

export interface Tarea {
  clave: string;
  /** Clave de icono: el tipo de registro o `calendario`. */
  icono: string;
  /** Qué hacer, en imperativo. */
  accion: string;
  /** Sobre qué: el título del registro, si hay uno. */
  sobre: string | null;
  boton: string;
  href: string;
  fecha: string | null;
  vencida: boolean;
  recordatorioId: string | null;
}

function accionDe(r: RegistroParaTarea): Pick<Tarea, "accion" | "boton" | "href"> {
  if (r.estado === "actualizar") return { accion: "Actualízalo en CvLAC", boton: "Ver qué copiar", href: `/copiar?id=${r.id}` };
  if (r.estado === "preparado") return { accion: "Pásalo a CvLAC", boton: "Llevar a CvLAC", href: `/copiar?id=${r.id}` };
  const campos = r.faltantes.filter((f) => f.clave !== "_soporte");
  const primero = campos[0];
  if (!primero) return { accion: "Adjunta el soporte", boton: "Adjuntar soporte", href: `/registros?abrir=${r.id}&campo=_soporte` };
  const cuantos = r.faltantes.length;
  return {
    accion: cuantos === 1 ? `Completa: ${primero.etiqueta}` : `Completa ${cuantos} datos`,
    boton: cuantos === 1 ? "Completar dato" : "Completar datos",
    href: `/registros?abrir=${r.id}&campo=${primero.clave}`,
  };
}

const ORDEN: Record<Estado, number> = { actualizar: 0, preparado: 1, pendiente: 2, reportado: 3 };

export function tareasPendientes(registros: readonly RegistroParaTarea[], recordatorios: readonly RecordatorioParaTarea[], hoy: string): Tarea[] {
  const porId = new Map(registros.map((r) => [r.id, r]));
  const vistos = new Set<string>();
  const urgentes: Tarea[] = [];
  const futuras: Tarea[] = [];

  for (const x of [...recordatorios].filter((r) => !r.completadoEn).sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const r = x.registroId ? porId.get(x.registroId) : undefined;
    // Un registro aparece una sola vez, con su fecha más cercana.
    if (r && vistos.has(r.id)) continue;
    if (r) vistos.add(r.id);
    const abierto = r && r.estado !== "reportado" ? accionDe(r) : null;
    const tarea: Tarea = {
      clave: `rec-${x.id}`,
      icono: r?.tipo ?? "calendario",
      accion: x.titulo,
      sobre: r?.titulo ?? null,
      boton: abierto?.boton ?? (r ? "Abrir registro" : "Marcar como hecho"),
      href: abierto?.href ?? (r ? `/registros?abrir=${r.id}` : "/inicio?agenda=1"),
      fecha: x.fecha,
      vencida: x.fecha < hoy,
      recordatorioId: x.id,
    };
    (x.fecha <= hoy ? urgentes : futuras).push(tarea);
  }

  const sueltas = registros
    .filter((r) => r.estado !== "reportado" && !vistos.has(r.id))
    .sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || a.faltantes.length - b.faltantes.length || b.actualizadoEn.localeCompare(a.actualizadoEn))
    .map((r): Tarea => ({ clave: `reg-${r.id}`, icono: r.tipo, sobre: r.titulo, fecha: null, vencida: false, recordatorioId: null, ...accionDe(r) }));

  return [...urgentes, ...futuras.filter((t) => t.fecha! <= sumar(hoy, 7)), ...sueltas, ...futuras.filter((t) => t.fecha! > sumar(hoy, 7))];
}

function sumar(dia: string, dias: number): string {
  const d = new Date(`${dia}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

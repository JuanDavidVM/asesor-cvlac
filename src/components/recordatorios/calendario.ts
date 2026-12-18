/**
 * Cuadrícula del calendario de recordatorios. Módulo puro: trabaja con fechas
 * `AAAA-MM-DD` en texto, sin zona horaria, y `hoy` llega del servidor en
 * Colombia. La semana empieza el lunes, como en los calendarios de Colombia.
 */
export const NOMBRES_MES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

export const DIAS_SEMANA = [
  { corto: "lun", largo: "lunes" },
  { corto: "mar", largo: "martes" },
  { corto: "mié", largo: "miércoles" },
  { corto: "jue", largo: "jueves" },
  { corto: "vie", largo: "viernes" },
  { corto: "sáb", largo: "sábado" },
  { corto: "dom", largo: "domingo" },
] as const;

export interface Mes {
  anio: number;
  /** De 1 a 12. */
  mes: number;
}

export interface DiaCuadricula {
  fecha: string;
  dia: number;
  /** Falso en los días de relleno del mes anterior o siguiente. */
  delMes: boolean;
}

const dosCifras = (n: number) => String(n).padStart(2, "0");

/** `2027-01`. */
export function claveMes({ anio, mes }: Mes): string {
  return `${anio}-${dosCifras(mes)}`;
}

/** El mes de `?mes=AAAA-MM`; si falta o no vale, el de `hoy`. */
export function analizarMes(texto: string | undefined, hoy: string): Mes {
  const m = /^(\d{4})-(\d{2})$/.exec(texto ?? "");
  const anio = Number(m?.[1]);
  const mes = Number(m?.[2]);
  if (m && anio >= 1900 && anio <= 2100 && mes >= 1 && mes <= 12) return { anio, mes };
  return { anio: Number(hoy.slice(0, 4)), mes: Number(hoy.slice(5, 7)) };
}

/** El mes `delta` meses antes o después. */
export function mesVecino({ anio, mes }: Mes, delta: number): Mes {
  const total = anio * 12 + (mes - 1) + delta;
  return { anio: Math.floor(total / 12), mes: (total % 12) + 1 };
}

/** «diciembre de 2026». */
export function nombreMes({ anio, mes }: Mes): string {
  return `${NOMBRES_MES[mes - 1]} de ${anio}`;
}

/** Semanas completas, de lunes a domingo, que cubren el mes. */
export function cuadriculaMes({ anio, mes }: Mes): DiaCuadricula[][] {
  const primero = new Date(Date.UTC(anio, mes - 1, 1));
  // getUTCDay: 0 domingo … 6 sábado; con lunes primero, el domingo va al final.
  const desplazamiento = (primero.getUTCDay() + 6) % 7;
  const diasDelMes = new Date(Date.UTC(anio, mes, 0)).getUTCDate();
  const celdas = Math.ceil((desplazamiento + diasDelMes) / 7) * 7;

  const semanas: DiaCuadricula[][] = [];
  for (let i = 0; i < celdas; i++) {
    const d = new Date(Date.UTC(anio, mes - 1, 1 - desplazamiento + i));
    const dia: DiaCuadricula = {
      fecha: d.toISOString().slice(0, 10),
      dia: d.getUTCDate(),
      delMes: d.getUTCMonth() === mes - 1,
    };
    if (i % 7 === 0) semanas.push([]);
    semanas[semanas.length - 1]!.push(dia);
  }
  return semanas;
}

/** Los recordatorios de cada día, en el orden en que llegan. */
export function porDia<T extends { fecha: string }>(recordatorios: readonly T[]): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const r of recordatorios) {
    const lista = mapa.get(r.fecha);
    if (lista) lista.push(r);
    else mapa.set(r.fecha, [r]);
  }
  return mapa;
}

/** «lunes 21 de diciembre». */
export function nombreDia(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  const semana = DIAS_SEMANA[(d.getUTCDay() + 6) % 7]!.largo;
  return `${semana} ${d.getUTCDate()} de ${NOMBRES_MES[d.getUTCMonth()]}`;
}

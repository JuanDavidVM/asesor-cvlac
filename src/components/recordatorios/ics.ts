/**
 * «Añadir a mi calendario»: un recordatorio como evento de día completo, en un
 * archivo iCalendar (RFC 5545) o en un enlace de Google Calendar. Módulo puro.
 *
 * Es una copia: si el recordatorio cambia en Trayecta, el evento no se entera.
 * El enlace de Google lleva solo el título, la fecha y el enlace al
 * recordatorio, nunca la nota: viaja en la URL a un tercero.
 */
export interface EventoRecordatorio {
  id: string;
  titulo: string;
  /** `AAAA-MM-DD`. */
  fecha: string;
  nota: string | null;
  /** Días de antelación del aviso por correo; el evento lleva la misma alarma. */
  avisoDias: number | null;
}

/** Hora local del evento a la que suena la alarma. */
const HORA_ALARMA = 8;

const sinGuiones = (fecha: string) => fecha.replaceAll("-", "");

/** El día siguiente: en iCalendar el fin de un evento de día completo no se incluye. */
export function diaSiguiente(fecha: string): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Texto de iCalendar: escapa `\`, `;`, `,` y los saltos de línea. */
export function escaparIcs(texto: string): string {
  return texto.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
}

/** Corta líneas de más de 75 octetos, sin partir un carácter, como pide el RFC 5545. */
export function plegarLinea(linea: string): string {
  const codificador = new TextEncoder();
  const partes: string[] = [];
  let actual = "";
  let octetos = 0;
  for (const caracter of linea) {
    const tam = codificador.encode(caracter).length;
    // La primera línea tiene 75 octetos; las siguientes, 74 más el espacio inicial.
    const limite = partes.length === 0 ? 75 : 74;
    if (octetos + tam > limite) {
      partes.push(actual);
      actual = "";
      octetos = 0;
    }
    actual += caracter;
    octetos += tam;
  }
  partes.push(actual);
  return partes.join("\r\n ");
}

/** Alarma a las 8:00 del día de aviso: el mismo día, `PT8H`; un día antes, `-PT16H`. */
export function disparoAlarma(avisoDias: number): string {
  const horas = HORA_ALARMA - avisoDias * 24;
  if (horas >= 0) return `PT${horas}H`;
  const total = -horas;
  const dias = Math.floor(total / 24);
  const resto = total % 24;
  return `-P${dias > 0 ? `${dias}D` : ""}T${resto}H`;
}

/** `20261217T053000Z`. */
function marcaUtc(ahora: Date): string {
  return ahora.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function evento(r: EventoRecordatorio, url: string, ahora: Date): string[] {
  const descripcion = [r.nota?.trim(), `En Trayecta: ${url}`].filter(Boolean).join("\n\n");
  const lineas = [
    "BEGIN:VEVENT",
    `UID:recordatorio-${r.id}@trayecta`,
    `DTSTAMP:${marcaUtc(ahora)}`,
    `DTSTART;VALUE=DATE:${sinGuiones(r.fecha)}`,
    `DTEND;VALUE=DATE:${sinGuiones(diaSiguiente(r.fecha))}`,
    `SUMMARY:${escaparIcs(r.titulo)}`,
    `DESCRIPTION:${escaparIcs(descripcion)}`,
    `URL:${url}`,
    "TRANSP:TRANSPARENT",
  ];
  if (r.avisoDias !== null) {
    lineas.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escaparIcs(r.titulo)}`,
      `TRIGGER;RELATED=START:${disparoAlarma(r.avisoDias)}`,
      "END:VALARM",
    );
  }
  return [...lineas, "END:VEVENT"];
}

/** Un archivo `.ics` con uno o varios recordatorios, con saltos `\r\n`. */
export function icsRecordatorios(lista: readonly EventoRecordatorio[], { url, ahora = new Date() }: { url: string; ahora?: Date }): string {
  const lineas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Trayecta//Recordatorios//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...lista.flatMap((r) => evento(r, url, ahora)),
    "END:VCALENDAR",
  ];
  return lineas.map(plegarLinea).join("\r\n") + "\r\n";
}
export const icsRecordatorio = (r: EventoRecordatorio, opciones: { url: string; ahora?: Date }) => icsRecordatorios([r], opciones);

/** Enlace que abre Outlook en la web con el evento listo para guardar. Sin la nota. */
export function enlaceOutlook(r: Pick<EventoRecordatorio, "titulo" | "fecha">, url: string): string {
  const parametros = {
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: r.titulo,
    startdt: r.fecha,
    enddt: diaSiguiente(r.fecha),
    allday: "true",
    body: `Recordatorio de Trayecta: ${url}`,
  };
  // Outlook muestra los «+» tal cual: los espacios van como %20.
  return `https://outlook.office.com/calendar/0/deeplink/compose?${Object.entries(parametros).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

/** Enlace que abre Google Calendar con el evento listo para guardar. Sin la nota. */
export function enlaceGoogle(r: Pick<EventoRecordatorio, "titulo" | "fecha">, url: string): string {
  const parametros = new URLSearchParams({
    action: "TEMPLATE",
    text: r.titulo,
    dates: `${sinGuiones(r.fecha)}/${sinGuiones(diaSiguiente(r.fecha))}`,
    details: `Recordatorio de Trayecta: ${url}`,
  });
  return `https://calendar.google.com/calendar/render?${parametros.toString()}`;
}

/** `recordatorio-2026-12-21.ics`. */
export function nombreArchivoIcs(fecha: string): string {
  return `recordatorio-${fecha}.ics`;
}

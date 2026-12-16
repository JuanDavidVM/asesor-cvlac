/**
 * Texto del correo de aviso. Módulo puro.
 *
 * Todo lo que escribió la persona se escapa: un título con `<a href>` no debe
 * convertirse en un enlace dentro del correo.
 */
export interface RecordatorioAvisado {
  titulo: string;
  fecha: string;
  nota: string | null;
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** `2026-12-21` → `lunes 21 de diciembre de 2026`. */
export function fechaLarga(fecha: string): string {
  return new Date(`${fecha}T12:00:00Z`).toLocaleDateString("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** «vence hoy», «vence mañana» o «vence en 3 días». */
export function cuandoVence(fecha: string, hoy: string): string {
  const dias = Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86_400_000);
  if (dias <= 0) return "vence hoy";
  if (dias === 1) return "vence mañana";
  return `vence en ${dias} días`;
}

const recortar = (texto: string, maximo: number) => (texto.length > maximo ? `${texto.slice(0, maximo - 1)}…` : texto);

export function componerAviso({
  nombre,
  recordatorios,
  hoy,
  appUrl,
}: {
  nombre: string;
  recordatorios: readonly RecordatorioAvisado[];
  hoy: string;
  appUrl: string;
}): { asunto: string; html: string; texto: string } {
  const primero = recordatorios[0];
  if (!primero) throw new Error("Un aviso necesita al menos un recordatorio.");
  // Sin saltos de línea en el asunto: romperían la cabecera.
  const unaLinea = (texto: string) => texto.replace(/\s+/g, " ").trim();
  const asunto =
    recordatorios.length === 1
      ? `Recordatorio: ${recortar(unaLinea(primero.titulo), 80)} (${cuandoVence(primero.fecha, hoy)})`
      : `Tienes ${recordatorios.length} recordatorios próximos`;
  const saludo = `Hola, ${unaLinea(nombre).split(" ")[0] || "investigador"}:`;
  const enlace = `${appUrl.replace(/\/$/, "")}/recordatorios`;

  const texto = [
    saludo,
    "",
    recordatorios.length === 1 ? "Este recordatorio se acerca:" : "Estos recordatorios se acercan:",
    "",
    ...recordatorios.flatMap((r) => [
      `- ${unaLinea(r.titulo)}: ${fechaLarga(r.fecha)}, ${cuandoVence(r.fecha, hoy)}.`,
      ...(r.nota ? [`  ${unaLinea(r.nota)}`] : []),
    ]),
    "",
    `Míralos en Trayecta: ${enlace}`,
    "",
    "Recibes este correo porque pediste un aviso en esos recordatorios. Para no recibir más, quita el aviso al editarlos.",
  ].join("\n");

  const html = `<!doctype html>
<html lang="es"><body style="font-family:Arial,sans-serif;color:#0a1628;line-height:1.5">
<p>${escaparHtml(saludo)}</p>
<p>${recordatorios.length === 1 ? "Este recordatorio se acerca:" : "Estos recordatorios se acercan:"}</p>
<ul>
${recordatorios
  .map(
    (r) =>
      `<li><b>${escaparHtml(r.titulo)}</b>: ${escaparHtml(fechaLarga(r.fecha))}, ${cuandoVence(r.fecha, hoy)}.` +
      (r.nota ? `<br><span style="color:#4a5568">${escaparHtml(r.nota)}</span>` : "") +
      "</li>",
  )
  .join("\n")}
</ul>
<p><a href="${escaparHtml(enlace)}" style="color:#004f9f">Míralos en Trayecta</a></p>
<p style="color:#4a5568;font-size:12px">Recibes este correo porque pediste un aviso en esos recordatorios. Para no recibir más, quita el aviso al editarlos.</p>
</body></html>`;

  return { asunto, html, texto };
}

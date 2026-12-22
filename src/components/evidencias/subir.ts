import type { TipoRegistro } from "@/features/comun/registros";
import type { Evidencia } from "@/features/evidencias/casos-de-uso";
import { confirmarSubida, prepararSubida } from "@/features/evidencias/acciones";

import { primerError, revisarArchivo } from "./archivo";

export type ResultadoSubida = { ok: true; evidencia: Evidencia } | { ok: false; mensaje: string };

/**
 * Sube un archivo en los tres pasos del contrato: pedir la subida, enviar el
 * archivo directo al almacenamiento y confirmarla. El archivo no pasa por el
 * servidor de la app. `XMLHttpRequest` y no `fetch`, porque da el progreso.
 */
export async function subirEvidencia(
  archivo: File,
  registro: { tipo: TipoRegistro; id: string },
  progreso: (fraccion: number) => void,
): Promise<ResultadoSubida> {
  const revision = revisarArchivo(archivo);
  if (!revision.ok) return revision;

  const pedida = await prepararSubida({
    registroTipo: registro.tipo,
    registroId: registro.id,
    nombre: revision.nombre,
    tipo: revision.tipo,
    tamano: revision.tamano,
  });
  if (!pedida.ok) return { ok: false, mensaje: primerError(pedida) };

  const { id, subida } = pedida.datos;
  const enviado = await enviar(subida.url, subida.cabeceras, archivo, progreso);
  if (!enviado) {
    // Sin confirmar, la subida no se ve y se retira sola en una hora.
    return { ok: false, mensaje: "No se pudo enviar el archivo. Revisa tu conexión e inténtalo de nuevo." };
  }

  const confirmada = await confirmarSubida(id);
  return confirmada.ok ? { ok: true, evidencia: confirmada.datos.evidencia } : { ok: false, mensaje: primerError(confirmada) };
}

function enviar(url: string, cabeceras: Record<string, string>, archivo: File, progreso: (f: number) => void): Promise<boolean> {
  return new Promise((resolver) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [nombre, valor] of Object.entries(cabeceras)) xhr.setRequestHeader(nombre, valor);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progreso(e.loaded / e.total);
    };
    xhr.onload = () => resolver(xhr.status >= 200 && xhr.status < 300);
    xhr.onerror = () => resolver(false);
    xhr.onabort = () => resolver(false);
    xhr.send(archivo);
  });
}

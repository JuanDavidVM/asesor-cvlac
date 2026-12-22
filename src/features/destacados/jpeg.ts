/**
 * Lectura mínima de JPEG. Módulo puro.
 *
 * Una foto de celular trae dentro la ubicación GPS, la fecha y el equipo. Como
 * estas fotos son públicas, se descarta todo segmento que no haga falta para
 * pintarla, y de paso se obtiene su tamaño.
 */
export interface JpegLimpio {
  contenido: Uint8Array;
  ancho: number;
  alto: number;
}

/** Devuelve `null` si no es un JPEG completo y bien formado. */
export function limpiarJpeg(b: Uint8Array): JpegLimpio | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const partes: Uint8Array[] = [b.subarray(0, 2)];
  let ancho = 0;
  let alto = 0;
  let i = 2;

  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const marca = b[i + 1]!;
    if (marca === 0xff) {
      i += 1; // relleno permitido entre segmentos
      continue;
    }
    const largo = (b[i + 2]! << 8) | b[i + 3]!;
    const fin = i + 2 + largo;
    if (largo < 2 || fin > b.length) return null;

    const esMarco = marca >= 0xc0 && marca <= 0xcf && marca !== 0xc4 && marca !== 0xc8 && marca !== 0xcc;
    if (esMarco && largo >= 7) {
      alto = (b[i + 5]! << 8) | b[i + 6]!;
      ancho = (b[i + 7]! << 8) | b[i + 8]!;
    }

    // APP1 (EXIF, XMP), APP13 (IPTC), comentarios y demás: fuera. Quedan JFIF
    // (APP0), el perfil de color (APP2) y Adobe (APP14), que cambian el color.
    const esApp = marca >= 0xe0 && marca <= 0xef;
    const util = marca === 0xe0 || marca === 0xe2 || marca === 0xee;
    if (marca !== 0xfe && (!esApp || util)) partes.push(b.subarray(i, fin));

    if (marca === 0xda) {
      if (!ancho || !alto) return null;
      // Datos de imagen hasta el final. Lo que venga tras el último EOI se corta.
      let cierre = b.length - 2;
      while (cierre > fin && !(b[cierre] === 0xff && b[cierre + 1] === 0xd9)) cierre -= 1;
      if (cierre <= fin) return null;
      partes.push(b.subarray(fin, cierre + 2));
      const contenido = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
      let pos = 0;
      for (const p of partes) {
        contenido.set(p, pos);
        pos += p.length;
      }
      return { contenido, ancho, alto };
    }
    i = fin;
  }
  return null;
}

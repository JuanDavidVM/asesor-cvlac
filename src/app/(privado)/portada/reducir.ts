const LADO = 1600;
const TOPE = 1.9 * 1024 * 1024;

/** Reduce la foto en el equipo y la convierte a JPEG. De paso se pierden sus metadatos. */
export async function reducirFoto(archivo: File): Promise<File> {
  const mapa = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO / Math.max(mapa.width, mapa.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(mapa.width * escala);
  lienzo.height = Math.round(mapa.height * escala);
  const ctx = lienzo.getContext("2d")!;
  // Una imagen con transparencia quedaría sobre negro.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.drawImage(mapa, 0, 0, lienzo.width, lienzo.height);
  mapa.close();
  for (const calidad of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, "image/jpeg", calidad));
    if (blob && blob.size <= TOPE) return new File([blob], "foto.jpg", { type: "image/jpeg" });
  }
  throw new Error("La imagen pesa demasiado.");
}

import { redirect } from "next/navigation";

/** Envía una dirección vieja a su nuevo lugar y conserva los parámetros que se indiquen. */
export function llevarA(destino: string, fijos: Record<string, string>, params: Record<string, string | string[] | undefined>, conservar: string[] = []): never {
  const q = new URLSearchParams(fijos);
  for (const k of conservar) {
    const v = params[k];
    if (typeof v === "string" && v) q.set(k, v);
  }
  const s = q.toString();
  redirect(s ? `${destino}?${s}` : destino);
}

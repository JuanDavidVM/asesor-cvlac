import "@/server/solo-servidor";

import { revalidatePath } from "next/cache";

import type { Respuesta } from "@/server/errors";

/**
 * Un cambio en un apartado se ve en todos: inicio, registros, soportes, agenda,
 * CvLAC y perfil leen los mismos datos. Tras guardar, ninguna página queda con
 * una copia vieja, tampoco al volver atrás.
 */
export async function refrescando<T>(operacion: Promise<Respuesta<T>>): Promise<Respuesta<T>> {
  const r = await operacion;
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

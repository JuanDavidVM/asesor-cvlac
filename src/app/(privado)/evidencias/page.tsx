import { llevarA } from "@/components/redirigir";
import { exigirSesionEnRuta } from "@/server/auth/guardia";

export const dynamic = "force-dynamic";

/** Dirección anterior: ahora vive en `/registros`. */
export default async function EvidenciasPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await exigirSesionEnRuta();
  llevarA("/registros", { vista: "soportes" }, await searchParams, ["ver", "registro"]);
}

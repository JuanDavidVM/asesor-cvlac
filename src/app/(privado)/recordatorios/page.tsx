import { llevarA } from "@/components/redirigir";
import { exigirSesionEnRuta } from "@/server/auth/guardia";

export const dynamic = "force-dynamic";

/** Dirección anterior: ahora vive en `/inicio`. */
export default async function RecordatoriosPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await exigirSesionEnRuta();
  llevarA("/inicio", { agenda: "1" }, await searchParams, []);
}

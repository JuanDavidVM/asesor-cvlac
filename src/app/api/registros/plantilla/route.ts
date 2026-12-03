import { libroPlantilla } from "@/features/excel/exportacion";
import { TIPO_XLSX } from "@/features/excel/libro";

/** Plantilla sugerida para llevar la producción en Excel. No tiene datos personales. */
export const dynamic = "force-dynamic";

export function GET() {
  return new Response(libroPlantilla() as BodyInit, {
    headers: {
      "Content-Type": TIPO_XLSX,
      "Content-Disposition": 'attachment; filename="plantilla-produccion-trayecta.xlsx"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

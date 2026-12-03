import type { Metadata } from "next";

import { Aviso } from "@/components/ui";
import { listarRegistros } from "@/features/registros/acciones";

import { Trayectoria } from "./trayectoria";

export const metadata: Metadata = { title: "Mi trayectoria" };
export const dynamic = "force-dynamic";

export default async function TrayectoriaPage() {
  const r = await listarRegistros();
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <h1>Mi trayectoria</h1>
          <p>Tu producción año por año. Los registros sin fecha aparecen aparte para que les pongas una.</p>
        </div>
      </div>
      {r.ok ? <Trayectoria registros={r.datos.registros} /> : <Aviso tipo="error">{r.mensaje}</Aviso>}
    </div>
  );
}

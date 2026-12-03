import type { Metadata } from "next";
import Link from "next/link";

import { Importador } from "./importador";

export const metadata: Metadata = { title: "Importar desde Excel" };
export const dynamic = "force-dynamic";

export default function ImportarPage() {
  return (
    <div className="contenedor">
      <div className="encabezado">
        <div>
          <Link href="/registros" className="btn btn-secundario btn-sm">
            Volver a Registros
          </Link>
          <h1 style={{ marginTop: 14 }}>Importar desde Excel</h1>
          <p>
            Sube la hoja donde llevas tu producción (.xlsx o .csv). No importa el orden ni el nombre de las columnas: Trayecta las reconoce y
            puedes corregir cualquiera antes de importar.
          </p>
        </div>
        <a href="/api/registros/plantilla" className="btn btn-secundario" download>
          Descargar plantilla
        </a>
      </div>
      <Importador />
    </div>
  );
}
